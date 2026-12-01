import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildNewtonSystem,
  isSingular,
  NEWTON_COLUMNS,
  type NewtonOptions,
  type NewtonSystem,
  newton,
  newtonRows,
} from '@/core/math/newton';
import { readInitialVector } from '@/core/parsers/numericExpression';
import { type NewtonInput, validateNewton } from '@/core/validators/newton';
import { newtonEpsilon, verifyNewton } from '@/core/verifiers/newton';

/** Exercises of docs/ejercicios-curso.md. */
const N1: [string, string] = ['x^2 + x*y - 10 = 0', 'y + 3x*y^2 = 57'];
const N3: [string, string] = ['ln(xy) + x^2*y^2 = 8', 'x^2 - y^3 = 9'];
const N4: [string, string] = ['x^2 + y^2 = 4', 'e^x - y = 1'];
const N5: [string, string] = [
  '2cos(x1) - sqrt(2)*cos(x2) = 1',
  '2sen(x1) - sqrt(2)*sen(x2) = -1',
];

const params = { tol: 1e-6, maxIter: 50 };

function build(equations: [string, string]): NewtonSystem {
  const system = buildNewtonSystem(equations);
  if (!system) throw new Error('Las ecuaciones deben ser válidas.');
  return system;
}

const solve = (
  equations: [string, string],
  options: Partial<NewtonOptions> & { x0: number[] },
) => newton(build(equations), { ...params, ...options });

const verifies = (result: ReturnType<typeof newton>, tol = params.tol) =>
  verifyNewton(result, newtonEpsilon(result, tol)).ok;

const input = (overrides: Partial<NewtonInput> = {}): NewtonInput => ({
  equations: N1,
  x0: [1.5, 3.5],
  ...params,
  ...overrides,
});

describe('N-1 · worked example, x⁽⁰⁾ = (1.5, 3.5)', () => {
  const result = solve(N1, { x0: [1.5, 3.5] });

  it('passes the validator', () => {
    expect(validateNewton(input())).toEqual({
      ok: true,
      errors: [],
      warnings: [],
    });
  });

  it('builds J = [[2x + y, x], [3y², 1 + 6xy]] with derivative()', () => {
    const { jacobian } = build(N1);
    const at = { x: 2, y: 3 };
    expect(jacobian.map((row) => row.map((d) => d.evaluate(at)))).toEqual([
      [7, 2],
      [27, 37],
    ]);
    expect(build(N1).jacobianTex[0][0]).toContain('x');
  });

  it('iteration 1: F = (−2.5, 1.625), J = [[6.5, 1.5], [36.75, 32.5]] → (2.0360, 2.8439)', () => {
    const [first, second] = result.steps;
    expect(first.F).toEqual([-2.5, 1.625]);
    expect(first.J).toEqual([
      [6.5, 1.5],
      [36.75, 32.5],
    ]);
    expect(first.det).toBe(156.125);
    expect(first.update?.inverse[0][0]).toBeCloseTo(32.5 / 156.125, 12);
    expect(first.update?.delta[0]).toBeCloseTo(-0.536, 4);
    expect(first.update?.delta[1]).toBeCloseTo(0.6561, 4);
    expect(second.x[0]).toBeCloseTo(2.036, 4);
    expect(second.x[1]).toBeCloseTo(2.8439, 4);
  });

  it('iteration 2 with full precision ≈ (1.9987, 3.0023)', () => {
    expect(result.steps[2].x[0]).toBeCloseTo(1.9987, 4);
    expect(result.steps[2].x[1]).toBeCloseTo(3.0023, 4);
  });

  it('converges to (2, 3) with max|Δ| ≤ tol and verifies', () => {
    expect(result.converged).toBe(true);
    expect(result.solution.stop).toBe('converged');
    expect(result.warnings).toEqual([]);
    expect(result.solution.x[0]).toBeCloseTo(2, 10);
    expect(result.solution.x[1]).toBeCloseTo(3, 10);
    expect(result.steps.at(-1)?.error).toBeLessThanOrEqual(params.tol);
    expect(result.steps.at(-2)?.error ?? Infinity).toBeGreaterThan(params.tol);
    expect(result.steps.at(-1)?.update).toBeNull();
    expect(verifies(result)).toBe(true);
  });

  it('gives the table: k, xₖ, yₖ, f₁, f₂, det(J) and the error', () => {
    expect(NEWTON_COLUMNS.map((c) => c.key)).toEqual([
      'x',
      'y',
      'f1',
      'f2',
      'detJ',
    ]);
    const rows = newtonRows(result.steps);
    expect(rows[0]).toEqual({
      k: 0,
      values: { x: 1.5, y: 3.5, f1: -2.5, f2: 1.625, detJ: 156.125 },
      error: null,
    });
    expect(rows).toHaveLength(result.steps.length);
  });
});

describe('N-1 · "Redondear como en clase" to 4 decimals (HU-31)', () => {
  const rounded = solve(N1, {
    x0: [1.5, 3.5],
    tol: 1e-4,
    rounding: { enabled: true, decimals: 4 },
  });

  it('reproduces iteration 1 of the slide exactly: (2.0360, 2.8439)', () => {
    expect(rounded.steps[0].update?.delta).toEqual([-0.536, 0.6561]);
    expect(rounded.steps[1].x).toEqual([2.036, 2.8439]);
  });

  it('gets close to iteration 2 of the slide (1.999, 3.0022), 3·10⁻⁴ away', () => {
    const slide = [1.999, 3.0022];
    const [x, y] = rounded.steps[2].x;
    expect([x, y]).toEqual([1.9987, 3.0023]);
    // The slide differs by (−0.0003, +0.0001): it seems to round to fewer
    // decimals at some point, which this rounding does not reproduce.
    const difference = [x - slide[0], y - slide[1]];
    expect(difference[0]).toBeCloseTo(-0.0003, 10);
    expect(difference[1]).toBeCloseTo(0.0001, 10);
    expect(Math.max(...difference.map(Math.abs))).toBeLessThan(5e-4);
  });

  it('still converges to (2, 3)', () => {
    expect(rounded.converged).toBe(true);
    expect(rounded.solution.x).toEqual([2, 3]);
  });
});

describe('N-4 and N-5 · converge and verify', () => {
  it('N-4 (mixture), x⁽⁰⁾ = (1, 1) → (1.004169, 1.729637)', () => {
    const result = solve(N4, { x0: [1, 1] });
    expect(result.converged).toBe(true);
    expect(result.solution.x[0]).toBeCloseTo(1.004169, 5);
    expect(result.solution.x[1]).toBeCloseTo(1.729637, 5);
    expect(verifies(result)).toBe(true);
  });

  it('N-5 (angles), x⁽⁰⁾ = (pi/9, pi/6) read as expressions → (0, π/4)', () => {
    const x0 = readInitialVector(['pi/9', 'pi/6']).values;
    if (!x0) throw new Error('x⁽⁰⁾ debe leerse.');
    expect(x0).toEqual([Math.PI / 9, Math.PI / 6]);
    expect(validateNewton(input({ equations: N5, x0 })).ok).toBe(true);
    const result = solve(N5, { x0 });
    expect(result.converged).toBe(true);
    expect(result.solution.x[0]).toBeCloseTo(0, 8);
    expect(result.solution.x[1]).toBeCloseTo(Math.PI / 4, 8);
    expect(verifies(result)).toBe(true);
  });
});

describe('stops with a clear message', () => {
  it('singular Jacobian: f₁ = x² + y² − 4, f₂ = xy − 1 at (0, 0)', () => {
    const result = solve(['x^2 + y^2 - 4', 'xy - 1'], { x0: [0, 0] });
    expect(result.solution.stop).toBe('singular');
    expect(result.converged).toBe(false);
    expect(result.iterations).toBe(0);
    expect(result.steps[0].det).toBe(0);
    expect(result.warnings[0]).toMatch(
      /^Jacobiano singular en \(0, 0\): prueba otro punto inicial\./,
    );
    expect(verifies(result)).toBe(false);
  });

  it('uses a relative threshold for det J, as LU', () => {
    expect(
      isSingular([
        [1e-20, 0],
        [0, 1e-20],
      ]),
    ).toBe(false);
    expect(
      isSingular([
        [1, 2],
        [2, 4 + 1e-14],
      ]),
    ).toBe(true);
    expect(
      isSingular([
        [1, 2],
        [2, 4.001],
      ]),
    ).toBe(false);
  });

  it('domain: N-3 from (−1, 2), where xy < 0 and ln(xy) is not real', () => {
    const result = solve(N3, { x0: [-1, 2] });
    expect(result.solution.stop).toBe('domain');
    expect(result.converged).toBe(false);
    expect(result.warnings[0]).toBe(
      'F no está definida en (−1, 2): f₁ no da un número real (NaN), por ejemplo por un ln o una raíz de un número negativo o una división entre 0. Prueba otro punto inicial.',
    );
    expect(Number.isNaN(result.steps[0].F[0])).toBe(true);
    expect(verifies(result)).toBe(false);
  });

  it('domain: an infinite value is named as such', () => {
    const result = solve(['1/x + y', 'x - y'], { x0: [0, 1] });
    expect(result.warnings[0]).toContain('f₁ da infinito');
  });

  it('a partial derivative that is not real stops it too', () => {
    // f₁ = sqrt(x) is 0 at x = 0, but ∂f₁/∂x = 1/(2√x) is infinite there.
    const result = solve(['sqrt(x) + y', 'x - y'], { x0: [0, 0] });
    expect(result.solution.stop).toBe('domain');
    expect(result.warnings[0]).toContain(
      'El Jacobiano no está definido en (0, 0): ∂f₁/∂x da infinito',
    );
  });

  it('says "No convergió" at maxIter', () => {
    const result = solve(N1, { x0: [1.5, 3.5], maxIter: 2 });
    expect(result.solution.stop).toBe('max-iter');
    expect(result.iterations).toBe(2);
    expect(result.warnings[0]).toMatch(/^No convergió: tras 2 iteraciones/);
  });
});

describe('validateNewton', () => {
  const errors = (overrides: Partial<NewtonInput>) =>
    validateNewton(input(overrides)).errors;

  it('blocks invalid expressions, naming the equation', () => {
    expect(errors({ equations: ['x^2 + (y', 'x - y'] })[0]).toMatch(
      /^f₁: Falta cerrar el paréntesis/,
    );
    expect(errors({ equations: ['x + y', 'x + z'] })[0]).toMatch(
      /^f₂: La variable «z» no está permitida/,
    );
  });

  it('blocks a non-finite (x₀, y₀), tol and maxIter', () => {
    expect(errors({ x0: [Number.NaN, 1] })).toContain(
      'x₀ no es un número finito: escribe un valor real.',
    );
    expect(errors({ x0: [1] })).toContain(
      'El punto inicial debe tener dos componentes, x₀ y y₀.',
    );
    expect(errors({ tol: 0 })).toContain('La tolerancia debe ser mayor que 0.');
    expect(errors({ maxIter: 1.5 })).toContain(
      'Las iteraciones máximas deben ser un número entero.',
    );
  });

  it('blocks systems whose Jacobian is singular everywhere', () => {
    expect(errors({ equations: ['3 = 0', 'x - y'] })[0]).toContain(
      'f₁ no depende de x ni de y',
    );
    expect(errors({ equations: ['x^2 - 1', 'sin(x)'] })[0]).toContain(
      'Ninguna ecuación usa y',
    );
  });
});

/** "3*x + (-2)*y - (5)" for a·x + b·y = e. */
const linear = (a: number, b: number, e: number) =>
  `(${a})*x + (${b})*y = ${e < 0 ? `(${e})` : e}`;

describe('properties', () => {
  it('on a random non-singular LINEAR 2×2 system, one iteration lands on the exact solution', () => {
    const coefficient = fc.integer({ min: -20, max: 20 });
    fc.assert(
      fc.property(
        fc
          .tuple(coefficient, coefficient, coefficient, coefficient)
          .filter(([a, b, c, d]) => a * d - b * c !== 0),
        fc.tuple(coefficient, coefficient),
        fc.tuple(
          fc.double({ min: -10, max: 10, noNaN: true }),
          fc.double({ min: -10, max: 10, noNaN: true }),
        ),
        ([a, b, c, d], [e, f], x0) => {
          const equations: [string, string] = [
            linear(a, b, e),
            linear(c, d, f),
          ];
          expect(validateNewton(input({ equations, x0 })).ok).toBe(true);
          const result = solve(equations, { x0 });
          // Cramer's rule.
          const det = a * d - b * c;
          const exact = [(e * d - b * f) / det, (a * f - e * c) / det];
          const scale = Math.max(
            1,
            ...exact.map(Math.abs),
            ...x0.map(Math.abs),
          );
          result.steps[1]?.x.forEach((value, i) => {
            expect(Math.abs(value - exact[i])).toBeLessThan(1e-9 * scale);
          });
          expect(result.converged).toBe(true);
          expect(result.iterations).toBeLessThanOrEqual(2);
          expect(verifies(result)).toBe(true);
        },
      ),
    );
  });

  it('every reported error is max|xₖ − xₖ₋₁| and xₖ₊₁ = xₖ − J⁻¹F', () => {
    // Parsing and derivative() are the slow part: build N-4 once, not per case.
    const n4 = build(N4);
    fc.assert(
      fc.property(
        fc.double({ min: 0.5, max: 3, noNaN: true }),
        fc.double({ min: 0.5, max: 3, noNaN: true }),
        (x, y) => {
          const { steps } = newton(n4, { ...params, x0: [x, y] });
          for (let k = 1; k < steps.length; k++) {
            const previous = steps[k - 1];
            const diff = Math.max(
              ...steps[k].x.map((v, i) => Math.abs(v - previous.x[i])),
            );
            expect(steps[k].error).toBe(diff);
            expect(previous.update?.next).toEqual(steps[k].x);
          }
        },
      ),
    );
  });
});
