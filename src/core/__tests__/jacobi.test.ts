import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  jacobi,
  jacobiColumns,
  jacobiCourseForm,
  jacobiRows,
} from '@/core/math/jacobi';
import { isStrictlyDiagonallyDominant, matVec } from '@/core/math/matrix';
import {
  applyRowOrder,
  describeReordering,
  findDominantOrder,
  swapsForOrder,
} from '@/core/math/reorder';
import type { LinearSystem, Matrix } from '@/core/types';
import { validateJacobi } from '@/core/validators/jacobi';
import { jacobiEpsilon, verifyJacobi } from '@/core/verifiers/jacobi';

/** Exercises of docs/ejercicios-curso.md. */
const J1: LinearSystem = {
  A: [
    [6, -2, 1],
    [1, 0, 4],
    [-2, 5, 0],
  ],
  b: [4.6, 14.5, 8.7],
};
const J2: LinearSystem = {
  A: [
    [10, 1, 2],
    [4, 6, -1],
    [-2, 3, 8],
  ],
  b: [3, 9, 51],
};
const J3: LinearSystem = {
  A: [
    [2, 5, -2],
    [1, -1, -3],
    [3, -1, 1],
  ],
  b: [-6, 6, 4],
};
const GS3: LinearSystem = {
  A: [
    [8, 5, 6],
    [16, 8, 12],
    [20, 80, 40],
  ],
  b: [620, 960, 3500],
};
/** Not dominant in any order: the iteration matrix has eigenvalues ±√6. */
const DIVERGENT: LinearSystem = {
  A: [
    [1, 2],
    [3, 1],
  ],
  b: [3, 4],
};

const params = { tol: 1e-6, maxIter: 100 };
const zeros = (n: number) => new Array<number>(n).fill(0);
const input = (system: LinearSystem, overrides = {}) => ({
  ...system,
  x0: zeros(system.A.length),
  ...params,
  ...overrides,
});
const solve = (system: LinearSystem, overrides = {}) =>
  jacobi(system, { x0: zeros(system.A.length), ...params, ...overrides });

const expectClose = (actual: number[], expected: number[], digits = 5) =>
  actual.forEach((value, i) => {
    expect(value).toBeCloseTo(expected[i], digits);
  });

describe('J-1 · zero on the diagonal (slide 13)', () => {
  it('the validator blocks it: a₂₂ = 0', () => {
    const validation = validateJacobi(input(J1));
    expect(validation.ok).toBe(false);
    expect(validation.errors[0]).toContain('a₂₂ = 0 en la fila 2');
    expect(validation.errors[0]).toContain('Intercambia las filas 2 y 3');
  });

  it('reorder.ts finds the order (1, 3, 2)', () => {
    const search = findDominantOrder(J1.A);
    expect(search.status).toBe('found');
    if (search.status !== 'found') return;
    expect(search.reordering.order.map((r) => r + 1)).toEqual([1, 3, 2]);
    expect(search.reordering.swaps).toEqual([[1, 2]]);
    expect(search.reordering.explanation).toBe('Intercambia las filas 2 y 3.');
  });

  it('after reordering it is valid, converges to (0.9, 2.1, 3.4) and verifies', () => {
    const search = findDominantOrder(J1.A);
    if (search.status !== 'found') throw new Error('Debe encontrar un orden.');
    const reordered = applyRowOrder(J1, search.reordering.order);
    expect(reordered.b).toEqual([4.6, 8.7, 14.5]);
    expect(validateJacobi(input(reordered))).toEqual({
      ok: true,
      errors: [],
      warnings: [],
    });
    const result = solve(reordered);
    expect(result.converged).toBe(true);
    expect(result.warnings).toEqual([]);
    expectClose(result.solution.x, [0.9, 2.1, 3.4]);
    expect(
      verifyJacobi(reordered, result, jacobiEpsilon(reordered.A, 1e-6)).ok,
    ).toBe(true);
  });
});

describe('J-2 · already dominant', () => {
  const result = solve(J2);

  it('passes the validator without warnings', () => {
    expect(validateJacobi(input(J2))).toEqual({
      ok: true,
      errors: [],
      warnings: [],
    });
    expect(findDominantOrder(J2.A)).toEqual({ status: 'already-dominant' });
  });

  it('starts at x⁽⁰⁾ = 0 and its first iterate is bᵢ / aᵢᵢ', () => {
    expect(result.steps[0]).toEqual({
      k: 0,
      x: [0, 0, 0],
      error: null,
      sums: [],
    });
    expect(result.steps[1].x).toEqual([0.3, 1.5, 6.375]);
    expect(result.steps[1].error).toBe(6.375);
  });

  it('converges directly to (−1, 3, 5) and verifies', () => {
    expect(result.converged).toBe(true);
    expect(result.iterations).toBe(result.steps.length - 1);
    expectClose(result.solution.x, [-1, 3, 5]);
    expect(verifyJacobi(J2, result, jacobiEpsilon(J2.A, 1e-6)).ok).toBe(true);
  });

  it('stops with ≤: the last error is ≤ tol and the one before is > tol', () => {
    const errors = result.steps.map((step) => step.error ?? Infinity);
    expect(errors.at(-1)).toBeLessThanOrEqual(1e-6);
    expect(errors.at(-2)).toBeGreaterThan(1e-6);
  });

  it('stops when the error equals tol exactly', () => {
    // With A = I the first step is exactly b, so its error is exactly 0.1.
    const system = {
      A: [
        [1, 0],
        [0, 1],
      ],
      b: [0.1, 0],
    };
    const exact = jacobi(system, { x0: [0, 0], tol: 0.1, maxIter: 5 });
    expect(exact.steps[1].error).toBe(0.1);
    expect(exact.converged).toBe(true);
    expect(exact.iterations).toBe(1);
  });

  it('accepts any x⁽⁰⁾, e.g. (π/9, √2, 1)', () => {
    const other = solve(J2, { x0: [Math.PI / 9, Math.SQRT2, 1] });
    expect(other.steps[0].x).toEqual([Math.PI / 9, Math.SQRT2, 1]);
    expectClose(other.solution.x, [-1, 3, 5]);
  });

  it('gives the table rows: k, each component and the error', () => {
    const names = ['x1', 'x2', 'x3'];
    expect(jacobiColumns(names).map((c) => c.label)).toEqual([
      'x₁⁽ᵏ⁾',
      'x₂⁽ᵏ⁾',
      'x₃⁽ᵏ⁾',
    ]);
    const rows = jacobiRows(result.steps, names);
    expect(rows[1]).toEqual({
      k: 1,
      values: { x1: 0.3, x2: 1.5, x3: 6.375 },
      error: 6.375,
    });
    expect(rows).toHaveLength(result.steps.length);
  });

  it('rounds every step as in class (HU-31)', () => {
    const rounded = solve(J2, { rounding: { enabled: true, decimals: 4 } });
    for (const step of rounded.steps) {
      for (const value of step.x) {
        expect(Math.abs(value * 1e4 - Math.round(value * 1e4))).toBeLessThan(
          1e-6,
        );
      }
    }
    expect(rounded.steps[2].x).toEqual([-1.125, 2.3625, 5.8875]);
    expectClose(rounded.solution.x, [-1, 3, 5], 3);
  });
});

describe('J-3 · dominant after reordering', () => {
  it('warns and suggests the order (3, 1, 2)', () => {
    const validation = validateJacobi(input(J3));
    expect(validation.ok).toBe(true);
    expect(validation.warnings[0]).toContain(
      'A no es estrictamente diagonal dominante',
    );
    expect(validation.warnings[0]).toContain('Reordenar filas');
  });

  it('reorder.ts finds (3, 1, 2), explains it and then converges to (1, −2, −1)', () => {
    const search = findDominantOrder(J3.A);
    if (search.status !== 'found') throw new Error('Debe encontrar un orden.');
    expect(search.reordering.order.map((r) => r + 1)).toEqual([3, 1, 2]);
    expect(search.reordering.explanation).toBe(
      'Intercambia las filas 1 y 3; después, las filas 2 y 3. Nuevo orden: f₃, f₁, f₂.',
    );
    const reordered = applyRowOrder(J3, search.reordering.order);
    expect(isStrictlyDiagonallyDominant(reordered.A).dominant).toBe(true);
    const result = solve(reordered);
    expect(result.converged).toBe(true);
    expectClose(result.solution.x, [1, -2, -1]);
    expect(
      verifyJacobi(reordered, result, jacobiEpsilon(reordered.A, 1e-6)).ok,
    ).toBe(true);
  });
});

describe('GS-3 · data center racks', () => {
  it('has no dominant permutation: the validator warns and lets it run', () => {
    expect(findDominantOrder(GS3.A)).toEqual({ status: 'none' });
    const validation = validateJacobi(input(GS3));
    expect(validation.ok).toBe(true);
    expect(validation.warnings).toHaveLength(1);
    expect(validation.warnings[0]).toContain(
      'Ninguna permutación de las filas la hace dominante',
    );
  });
});

describe('divergent system', () => {
  it('stops at maxIter and says "No convergió"', () => {
    const result = solve(DIVERGENT, { maxIter: 30 });
    expect(result.converged).toBe(false);
    expect(result.iterations).toBe(30);
    expect(result.steps).toHaveLength(31);
    expect(result.warnings[0]).toMatch(/^No convergió: tras 30 iteraciones/);
    const errors = result.steps.slice(1).map((step) => step.error as number);
    expect(errors.at(-1)).toBeGreaterThan(errors[0]);
    expect(
      verifyJacobi(DIVERGENT, result, jacobiEpsilon(DIVERGENT.A, 1e-6)).ok,
    ).toBe(false);
  });

  it('stops early when the values overflow', () => {
    const huge = {
      A: [
        [1e-3, 1e3],
        [1e3, 1e-3],
      ],
      b: [1, 1],
    };
    const result = solve(huge, { maxIter: 1000 });
    expect(result.converged).toBe(false);
    expect(result.iterations).toBeLessThan(1000);
    expect(result.warnings[0]).toContain('se desbordaron');
  });
});

describe('validateJacobi', () => {
  it('blocks invalid shapes, values and parameters', () => {
    const errors = (overrides: object) =>
      validateJacobi(input(J2, overrides)).errors;
    expect(errors({ A: [[1]], b: [1], x0: [0] })[0]).toBe(
      'El sistema debe tener al menos 2 ecuaciones.',
    );
    expect(errors({ x0: [0, 0] })).toContain(
      'x⁽⁰⁾ debe tener 3 elementos, pero tiene 2 elementos.',
    );
    expect(errors({ x0: [0, Number.NaN, 0] })).toContain(
      'El elemento 2 de x⁽⁰⁾ no es un número finito.',
    );
    expect(errors({ tol: 0 })).toContain('La tolerancia debe ser mayor que 0.');
    expect(errors({ maxIter: 0 })).toContain(
      'Las iteraciones máximas deben ser al menos 1.',
    );
  });

  it('suggests a swap when no dominant order exists but aᵢᵢ = 0', () => {
    const validation = validateJacobi(
      input({
        A: [
          [0, 1],
          [1, 1],
        ],
        b: [1, 2],
      }),
    );
    expect(validation.errors[0]).toContain('a₁₁ = 0 en la fila 1');
    expect(validation.errors[0]).toContain('Intercambia esa fila');
  });
});

describe('reorder.ts', () => {
  it('lists the swaps that build an order', () => {
    expect(swapsForOrder([0, 1, 2])).toEqual([]);
    expect(swapsForOrder([2, 0, 1])).toEqual([
      [0, 2],
      [1, 2],
    ]);
    expect(describeReordering([0, 1, 2])).toBe(
      'El orden de las filas no cambia.',
    );
  });

  it('always returns a dominant permutation of a shuffled dominant matrix', () => {
    fc.assert(
      fc.property(
        dominantSystem(),
        fc.integer({ min: 0, max: 1000 }),
        ({ A, b }, seed) => {
          const n = A.length;
          const order = shuffle(
            A.map((_, i) => i),
            seed,
          );
          const shuffled = applyRowOrder({ A, b }, order);
          const search = findDominantOrder(shuffled.A);
          expect(search.status).not.toBe('none');
          if (search.status !== 'found') return;
          const fixed = applyRowOrder(shuffled, search.reordering.order);
          expect(isStrictlyDiagonallyDominant(fixed.A).dominant).toBe(true);
          // A and b move together: row i of b follows row i of A.
          fixed.A.forEach((row, i) => {
            const original = A.findIndex(
              (r) => r === row || r.every((a, j) => a === row[j]),
            );
            expect(fixed.b[i]).toBe(b[original]);
          });
          expect(n).toBe(fixed.A.length);
        },
      ),
    );
  });
});

describe('course form D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B', () => {
  it('splits A into its diagonal and the rest', () => {
    expect(jacobiCourseForm(J2.A)).toEqual({
      D: [
        [10, 0, 0],
        [0, 6, 0],
        [0, 0, 8],
      ],
      DminusA: [
        [0, -1, -2],
        [-4, 0, 1],
        [2, -3, 0],
      ],
    });
  });

  it('gives the same iterates as the component formula', () => {
    const result = solve(J2);
    const { D, DminusA } = result.solution;
    for (let k = 1; k < result.steps.length; k++) {
      const rhs = matVec(DminusA, result.steps[k - 1].x).map(
        (v, i) => v + J2.b[i],
      );
      result.steps[k].x.forEach((value, i) => {
        expect(value).toBeCloseTo(rhs[i] / D[i][i], 12);
      });
    }
  });
});

/** Random strictly dominant A with |aᵢᵢ| ≥ 2 Σ|aᵢⱼ| + 1, so it converges fast. */
function dominantSystem(): fc.Arbitrary<LinearSystem> {
  return fc.integer({ min: 2, max: 6 }).chain((n) =>
    fc
      .tuple(
        fc.array(
          fc.array(fc.double({ min: -10, max: 10, noNaN: true }), {
            minLength: n,
            maxLength: n,
          }),
          { minLength: n, maxLength: n },
        ),
        fc.array(fc.constantFrom(-1, 1), { minLength: n, maxLength: n }),
        fc.array(fc.double({ min: -100, max: 100, noNaN: true }), {
          minLength: n,
          maxLength: n,
        }),
      )
      .map(([M, signs, b]) => {
        const A: Matrix = M.map((row, i) => {
          const off = row.reduce(
            (sum, a, j) => (j === i ? sum : sum + Math.abs(a)),
            0,
          );
          return row.map((a, j) => (j === i ? signs[i] * (2 * off + 1) : a));
        });
        return { A, b };
      }),
  );
}

function shuffle(values: number[], seed: number): number[] {
  const out = [...values];
  let s = seed + 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

describe('properties', () => {
  it('for a random dominant A it converges and ‖Ax − b‖∞ < ε', () => {
    fc.assert(
      fc.property(dominantSystem(), (system) => {
        const tol = 1e-8;
        const validation = validateJacobi(input(system, { tol }));
        expect(validation.ok).toBe(true);
        expect(validation.warnings).toEqual([]);
        const result = solve(system, { tol, maxIter: 1000 });
        expect(result.converged).toBe(true);
        const verification = verifyJacobi(
          system,
          result,
          jacobiEpsilon(system.A, tol),
        );
        expect(verification.ok).toBe(true);
        expect(verification.residual).toBeLessThan(verification.tolerance);
      }),
    );
  });

  it('every reported error is ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞', () => {
    fc.assert(
      fc.property(dominantSystem(), (system) => {
        const { steps } = solve(system);
        for (let k = 1; k < steps.length; k++) {
          const diff = Math.max(
            ...steps[k].x.map((v, i) => Math.abs(v - steps[k - 1].x[i])),
          );
          expect(steps[k].error).toBe(diff);
        }
      }),
    );
  });
});
