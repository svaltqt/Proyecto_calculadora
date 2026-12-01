import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  compareIterative,
  comparisonOmega,
} from '@/core/math/compareIterative';
import { jacobi, jacobiRows } from '@/core/math/jacobi';
import { applyRowOrder, findDominantOrder } from '@/core/math/reorder';
import { sor } from '@/core/math/sor';
import type { LinearSystem, Matrix, Vector } from '@/core/types';
import { toleranceFromDecimals } from '@/core/validators/params';
import {
  RELAXATION_LABELS,
  relaxationKind,
  sorMethodName,
  validateSor,
} from '@/core/validators/sor';
import { sorEpsilon, verifySor } from '@/core/verifiers/sor';

/** Exercises of docs/ejercicios-curso.md. */
const GS1: LinearSystem = {
  A: [
    [2, 2, -6],
    [-3, -5, 1],
    [7, 1, -2],
  ],
  b: [-8, -20, 5],
};
const GS2: LinearSystem = {
  A: [
    [12, 3, -5],
    [3, -8, -3],
    [5, 4, -12],
  ],
  b: [1, 1, 3],
};
const GS4: LinearSystem = {
  A: [
    [8, 2, 1],
    [2, 6, 1],
    [1, 2, 5],
  ],
  b: [960, 510, 610],
};
const SOR1: LinearSystem = {
  A: [
    [4, 3, 0],
    [3, 4, -1],
    [0, -1, 4],
  ],
  b: [24, 30, -24],
};
const SOR2: LinearSystem = {
  A: [
    [4, 1, -1],
    [-1, 3, 1],
    [2, 2, 5],
  ],
  b: [12, -8, 14],
};
const SOR3: LinearSystem = {
  A: [
    [3, 1, 1],
    [3, 3, 1],
    [1, 1, 5],
  ],
  b: [4, 0, 5],
};

const params = { tol: 1e-6, maxIter: 100, omega: 1 };
const zeros = (n: number) => new Array<number>(n).fill(0);
const input = (system: LinearSystem, overrides = {}) => ({
  ...system,
  x0: zeros(system.A.length),
  ...params,
  ...overrides,
});
const solve = (system: LinearSystem, overrides = {}) =>
  sor(system, { x0: zeros(system.A.length), ...params, ...overrides });
const verifies = (
  system: LinearSystem,
  result: ReturnType<typeof sor>,
  tol: number,
) => verifySor(system, result, sorEpsilon(system.A, tol)).ok;

const expectClose = (actual: number[], expected: number[], digits = 5) =>
  actual.forEach((value, i) => {
    expect(value).toBeCloseTo(expected[i], digits);
  });

/** Plain Gauss-Seidel, written independently of sor.ts. */
function gaussSeidel(
  { A, b }: LinearSystem,
  x0: Vector,
  tol: number,
  maxIter: number,
): Vector[] {
  const iterates = [[...x0]];
  let x = [...x0];
  for (let k = 1; k <= maxIter; k++) {
    const next = [...x];
    for (let i = 0; i < A.length; i++) {
      let sum = 0;
      for (let j = 0; j < A.length; j++) {
        if (j !== i) sum += A[i][j] * next[j];
      }
      next[i] = (b[i] - sum) / A[i][i];
    }
    const error = Math.max(...next.map((v, i) => Math.abs(v - x[i])));
    x = next;
    iterates.push(x);
    if (error <= tol) break;
  }
  return iterates;
}

describe('SOR-1 · ω = 1.25, x⁽⁰⁾ = (1, 1, 1), 7 decimals', () => {
  const tol = toleranceFromDecimals(7);
  const options = { x0: [1, 1, 1], tol, omega: 1.25 };
  const result = solve(SOR1, options);

  it('passes the validator with a warning: row 2 is only weakly dominant', () => {
    expect(tol).toBe(5e-8);
    const validation = validateSor(input(SOR1, options));
    expect(validation.ok).toBe(true);
    // |4| = |3| + |−1|: not strict, and no row order fixes it.
    expect(validation.warnings).toHaveLength(1);
    expect(validation.warnings[0]).toContain('en la fila 2');
    expect(validation.warnings[0]).toContain('SOR puede no converger');
    expect(sorMethodName(1.25)).toBe('SOR');
  });

  it('applies the course formula in the first iteration', () => {
    // x₁ = −0.25·1 + 1.25·(24 − 3·1)/4 = 6.3125
    // x₂ = −0.25·1 + 1.25·(30 − 3·6.3125 + 1)/4 = 3.5195313
    // x₃ = −0.25·1 + 1.25·(−24 + 3.5195313)/4 = −6.6501465
    const [x1, x2, x3] = result.steps[1].x;
    expect(x1).toBeCloseTo(6.3125, 12);
    expect(x2).toBeCloseTo(3.51953125, 12);
    expect(x3).toBeCloseTo(-6.650146484375, 12);
    expect(result.steps[1].gaussSeidel[0]).toBeCloseTo(5.25, 12);
  });

  it('converges to (3, 4, −5) and verifies', () => {
    expect(result.converged).toBe(true);
    expect(result.warnings).toEqual([]);
    expectClose(result.solution.x, [3, 4, -5], 7);
    expect(result.solution.omega).toBe(1.25);
    expect(verifies(SOR1, result, tol)).toBe(true);
  });

  it('stops with ≤ tol, as Jacobi', () => {
    const errors = result.steps.map((step) => step.error ?? Infinity);
    expect(errors.at(-1)).toBeLessThanOrEqual(tol);
    expect(errors.at(-2)).toBeGreaterThan(tol);
  });
});

describe('SOR-2 · ω = 1.2, tol < 0.02, x⁽⁰⁾ = (1, 1, 1)', () => {
  const options = { x0: [1, 1, 1], tol: 0.02, omega: 1.2 };

  it('converges near (4, −2, 2) and verifies', () => {
    expect(validateSor(input(SOR2, options)).ok).toBe(true);
    const result = solve(SOR2, options);
    expect(result.converged).toBe(true);
    expectClose(result.solution.x, [4, -2, 2], 1);
    expect(verifies(SOR2, result, 0.02)).toBe(true);
  });
});

describe('SOR-3 · ω = 1.2, tol < 0.01, x⁽⁰⁾ = (0, 0, 0)', () => {
  const options = { tol: 0.01, omega: 1.2 };

  it('warns that row 2 is not strictly dominant and lets it run', () => {
    const validation = validateSor(input(SOR3, options));
    expect(validation.ok).toBe(true);
    expect(validation.warnings).toHaveLength(1);
    expect(validation.warnings[0]).toContain(
      'A no es estrictamente diagonal dominante: en la fila 2',
    );
    expect(validation.warnings[0]).toContain('SOR puede no converger');
  });

  it('converges near (23/14, −2, 15/14) and verifies', () => {
    const result = solve(SOR3, options);
    expect(result.converged).toBe(true);
    expectClose(result.solution.x, [23 / 14, -2, 15 / 14], 1);
    expect(verifies(SOR3, result, 0.01)).toBe(true);
  });
});

describe('GS-1 · has to be reordered', () => {
  it('reorder.ts finds (3, 2, 1) and then Gauss-Seidel converges to (1, 4, 3)', () => {
    const validation = validateSor(input(GS1));
    expect(validation.ok).toBe(true);
    expect(validation.warnings[0]).toContain('Reordenar filas');
    expect(validation.warnings[0]).toContain('Gauss-Seidel puede no converger');

    const search = findDominantOrder(GS1.A);
    if (search.status !== 'found') throw new Error('Debe encontrar un orden.');
    expect(search.reordering.order.map((r) => r + 1)).toEqual([3, 2, 1]);
    expect(search.reordering.explanation).toBe('Intercambia las filas 1 y 3.');

    const reordered = applyRowOrder(GS1, search.reordering.order);
    expect(validateSor(input(reordered)).warnings).toEqual([]);
    const result = solve(reordered);
    expect(result.converged).toBe(true);
    expectClose(result.solution.x, [1, 4, 3]);
    expect(verifies(reordered, result, 1e-6)).toBe(true);
  });
});

describe('GS-2 and GS-4 · already dominant', () => {
  it('GS-2 converges and verifies', () => {
    expect(validateSor(input(GS2)).warnings).toEqual([]);
    const result = solve(GS2);
    expect(result.converged).toBe(true);
    expectClose(
      result.solution.x,
      [-0.020928116469517755, -0.03184713375796178, -0.26933575978161967],
    );
    expect(verifies(GS2, result, 1e-6)).toBe(true);
  });

  it('GS-4 converges to (99.803922, 37.205882, 87.156863) and verifies', () => {
    expect(validateSor(input(GS4)).warnings).toEqual([]);
    const result = solve(GS4);
    expect(result.converged).toBe(true);
    expectClose(result.solution.x, [99.803922, 37.205882, 87.156863]);
    expect(verifies(GS4, result, 1e-6)).toBe(true);
  });
});

describe('ω = 1 is Gauss-Seidel', () => {
  it('gives exactly the iterates of plain Gauss-Seidel', () => {
    for (const system of [GS2, GS4, SOR1]) {
      const result = solve(system);
      const expected = gaussSeidel(system, zeros(3), 1e-6, 100);
      expect(result.steps.map((step) => step.x)).toEqual(expected);
      for (const step of result.steps.slice(1)) {
        expect(step.x).toEqual(step.gaussSeidel);
      }
    }
  });

  it('names the method and the relaxation from ω', () => {
    expect(sorMethodName(1)).toBe('Gauss-Seidel');
    expect(RELAXATION_LABELS[relaxationKind(0.8)]).toBe('Subrelajación');
    expect(RELAXATION_LABELS[relaxationKind(1)]).toBe('Gauss-Seidel');
    expect(RELAXATION_LABELS[relaxationKind(1.5)]).toBe('Sobrerrelajación');
  });
});

describe('substeps (HU-21)', () => {
  it('update one coordinate at a time and end at x⁽ᵏ⁾', () => {
    const result = solve(SOR1, { omega: 1.25 });
    expect(result.steps[0].substeps).toEqual([]);
    for (let k = 1; k < result.steps.length; k++) {
      const previous = result.steps[k - 1].x;
      const { substeps, x } = result.steps[k];
      expect(substeps).toHaveLength(3);
      substeps.forEach((point, i) => {
        point.forEach((value, j) => {
          expect(value).toBe(j <= i ? x[j] : previous[j]);
        });
      });
      expect(substeps.at(-1)).toEqual(x);
    }
  });
});

describe('rounding as in class (HU-31)', () => {
  it('rounds every iterate to n decimals', () => {
    const rounded = solve(SOR1, {
      x0: [1, 1, 1],
      omega: 1.25,
      tol: 1e-4,
      rounding: { enabled: true, decimals: 4 },
    });
    for (const step of rounded.steps) {
      for (const value of step.x) {
        expect(Math.abs(value * 1e4 - Math.round(value * 1e4))).toBeLessThan(
          1e-6,
        );
      }
    }
    expect(rounded.steps[1].x).toEqual([6.3125, 3.5195, -6.6501]);
    expectClose(rounded.solution.x, [3, 4, -5], 3);
  });
});

describe('validateSor', () => {
  it('requires 0 < ω < 2', () => {
    expect(validateSor(input(GS4, { omega: 0 })).errors).toEqual([
      'ω debe ser mayor que 0.',
    ]);
    expect(validateSor(input(GS4, { omega: 2 })).errors).toEqual([
      'ω debe ser menor que 2.',
    ]);
    expect(validateSor(input(GS4, { omega: Number.NaN })).ok).toBe(false);
    expect(validateSor(input(GS4, { omega: 1.99 })).ok).toBe(true);
  });

  it('inherits the rules of Jacobi', () => {
    expect(validateSor(input(GS4, { tol: 0 })).errors).toEqual([
      'La tolerancia debe ser mayor que 0.',
    ]);
    const errors = validateSor(
      input(
        {
          A: [
            [0, 1],
            [1, 1],
          ],
          b: [1, 2],
        },
        { omega: 2.5 },
      ),
    ).errors;
    expect(errors.some((e) => e.includes('a₁₁ = 0 en la fila 1: SOR'))).toBe(
      true,
    );
    expect(errors).toContain('ω debe ser menor que 2.');
  });
});

describe('divergent system', () => {
  it('stops at maxIter, says "No convergió" and does not verify', () => {
    const system = {
      A: [
        [1, 2],
        [3, 1],
      ],
      b: [3, 4],
    };
    const result = solve(system, { x0: [0, 0], maxIter: 20 });
    expect(result.converged).toBe(false);
    expect(result.warnings[0]).toMatch(/^No convergió/);
    expect(verifies(system, result, 1e-6)).toBe(false);
  });
});

describe('compareIterative (HU-22)', () => {
  it('runs Jacobi, Gauss-Seidel and SOR with the same input', () => {
    const runs = compareIterative(SOR1, {
      x0: [1, 1, 1],
      tol: 1e-6,
      maxIter: 100,
      omega: 1.25,
    });
    expect(runs.map((run) => run.label)).toEqual([
      'Jacobi',
      'Gauss-Seidel',
      'SOR (ω = 1.25)',
    ]);
    for (const run of runs) {
      expect(run.converged).toBe(true);
      expect(run.errors).toHaveLength(run.iterations + 1);
      expectClose(run.x, [3, 4, -5]);
    }
    const [j, gs, relaxed] = runs.map((run) => run.iterations);
    expect(gs).toBeLessThan(j);
    expect(relaxed).toBeLessThan(gs);
  });

  it('uses ω = 1.25 for SOR when the chosen ω is 1', () => {
    expect(comparisonOmega(1)).toBe(1.25);
    expect(comparisonOmega(0.7)).toBe(0.7);
  });
});

describe('table rows', () => {
  it('reuses jacobiRows', () => {
    const result = solve(GS4);
    const rows = jacobiRows(result.steps, ['x', 'y', 'z']);
    expect(rows).toHaveLength(result.steps.length);
    expect(rows[1].values.x).toBe(result.steps[1].x[0]);
  });
});

/** Random strictly dominant A with |aᵢᵢ| ≥ 2 Σ|aᵢⱼ| + 1, as in the Jacobi tests. */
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

/** Dominant A with aᵢᵢ > 0 and aᵢⱼ ≤ 0 (j ≠ i), and b > 0. */
function dominantMMatrixSystem(): fc.Arbitrary<LinearSystem> {
  return dominantSystem().chain(({ A }) =>
    fc
      .array(fc.double({ min: 1, max: 100, noNaN: true }), {
        minLength: A.length,
        maxLength: A.length,
      })
      .map((b) => ({
        A: A.map((row, i) =>
          row.map((a, j) => (i === j ? Math.abs(a) : -Math.abs(a))),
        ),
        b,
      })),
  );
}

describe('properties', () => {
  /*
   * Diagonal dominance only guarantees SOR for 0 < ω < 2 / (1 + ρ(J)); with
   * |aᵢᵢ| ≥ 2Σ|aᵢⱼ| + 1, ρ(J) ≤ ½, so ω < 4/3 always converges (ω = 1.5 can
   * diverge when J has complex eigenvalues). With ω ≥ 0.8, the residual
   * after the last step stays below (|1/ω − 1| + ½)·|aᵢᵢ|·tol < ε.
   */
  it('for a random dominant A and any ω in [0.8, 1.3] it converges and ‖Ax − b‖∞ < ε', () => {
    fc.assert(
      fc.property(
        dominantSystem(),
        fc.double({ min: 0.8, max: 1.3, noNaN: true }),
        (system, omega) => {
          const tol = 1e-8;
          const validation = validateSor(input(system, { tol, omega }));
          expect(validation.ok).toBe(true);
          expect(validation.warnings).toEqual([]);
          const result = solve(system, { tol, omega, maxIter: 1000 });
          expect(result.converged).toBe(true);
          expect(verifies(system, result, tol)).toBe(true);
        },
      ),
    );
  });

  /*
   * Not true for every dominant A: with mixed signs a Jacobi step can cancel
   * out and fall below tol by chance while Jacobi is still far from x*
   * (fast-check found one). With aᵢᵢ > 0, aᵢⱼ ≤ 0, b > 0 and x⁽⁰⁾ = 0 both
   * methods climb monotonically to x* ≥ 0 and Gauss-Seidel's error is
   * componentwise ≤ Jacobi's (Stein–Rosenberg), so the comparison is fair.
   */
  it('on a dominant A, Gauss-Seidel needs no more iterations than Jacobi', () => {
    fc.assert(
      fc.property(dominantMMatrixSystem(), (system) => {
        const options = {
          x0: zeros(system.A.length),
          tol: 1e-8,
          maxIter: 1000,
        };
        const gs = sor(system, { ...options, omega: 1 });
        const j = jacobi(system, options);
        expect(gs.converged).toBe(true);
        expect(gs.iterations).toBeLessThanOrEqual(j.iterations);
      }),
    );
  });

  it('every reported error is ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞', () => {
    fc.assert(
      fc.property(dominantSystem(), (system) => {
        const { steps } = solve(system, { omega: 1.1 });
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
