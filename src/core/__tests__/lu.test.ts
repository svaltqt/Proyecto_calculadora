import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { luSolve } from '@/core/math/lu';
import { matMul, normInfMatrix, residual, subMat } from '@/core/math/matrix';
import type { Matrix } from '@/core/types';
import { findZeroPivot, validateLu } from '@/core/validators/lu';
import { verifyLu } from '@/core/verifiers/lu';

/** Examples of docs/ejercicios-curso.md. */
const LU1: Matrix = [
  [-2, 4, -1],
  [4, -5, 4],
  [-6, -3, -14],
];
const LU2 = {
  A: [
    [2, -3, 1],
    [-4, 9, 2],
    [6, -12, -2],
  ],
  b: [3, 4, -2],
};

const hasDecimals = (value: number, decimals: number) =>
  Math.abs(value * 10 ** decimals - Math.round(value * 10 ** decimals)) < 1e-6;

describe('LU-1 · elimination example (slide 7)', () => {
  const result = luSolve({ A: LU1, b: [1, 3, -23] });

  it('does the three operations of the slide', () => {
    expect(
      result.steps.map(({ targetRow, pivotRow, lambda }) => [
        targetRow + 1,
        pivotRow + 1,
        lambda,
      ]),
    ).toEqual([
      [2, 1, 2],
      [3, 1, -3],
      [3, 2, 5],
    ]);
    expect(result.steps.map((step) => step.operation)).toEqual([
      'f_{2} \\mathrel{+}= 2\\, f_{1}',
      'f_{3} \\mathrel{+}= -3\\, f_{1}',
      'f_{3} \\mathrel{+}= 5\\, f_{2}',
    ]);
  });

  it('gets L and U of the slide, with L_{q,p} = −λ', () => {
    expect(result.solution.L).toEqual([
      [1, 0, 0],
      [-2, 1, 0],
      [3, -5, 1],
    ]);
    expect(result.solution.U).toEqual([
      [-2, 4, -1],
      [0, 3, 2],
      [0, 0, -1],
    ]);
    expect(result.steps.map((step) => step.multiplier)).toEqual([-2, 3, -5]);
  });

  it('keeps the one-matrix view: U above, multipliers below', () => {
    expect(result.steps.at(-1)?.combined).toEqual([
      [-2, 4, -1],
      [-2, 3, 2],
      [3, -5, -1],
    ]);
    // After the first operation only L_{2,1} is known; row 3 is untouched.
    expect(result.steps[0].combined).toEqual([
      [-2, 4, -1],
      [-2, 3, 2],
      [-6, -3, -14],
    ]);
  });

  it('marks the cells that changed, b included (column n)', () => {
    expect(result.steps[0].changed).toEqual([
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ]);
  });
});

describe('LU-2 · solved example (slides 8 to 10)', () => {
  const result = luSolve(LU2);

  it('gets L, U, y = (3, 10, −1) and x = (4, 2, 1)', () => {
    expect(result.solution.L).toEqual([
      [1, 0, 0],
      [-2, 1, 0],
      [3, -1, 1],
    ]);
    expect(result.solution.U).toEqual([
      [2, -3, 1],
      [0, 3, 4],
      [0, 0, -1],
    ]);
    expect(result.solution.y).toEqual([3, 10, -1]);
    expect(result.solution.x).toEqual([4, 2, 1]);
  });

  it('computes det(A) = ∏ uᵢᵢ', () => {
    expect(result.solution.det).toBe(-6);
  });

  it('shows the substitutions term by term', () => {
    expect(result.solution.forward.map((step) => step.formula)).toEqual([
      'y_{1} = 3',
      'y_{2} = 4 - (-2)(3) = 10',
      'y_{3} = -2 - (3)(3) - (-1)(10) = -1',
    ]);
    expect(result.solution.backward[0].formula).toBe(
      'x_{3} = \\frac{-1}{-1} = 1',
    );
  });

  it('keeps the solution in every transformed system', () => {
    for (const step of result.steps) {
      expect(residual(step.matrix, [4, 2, 1], step.rhs)).toBeLessThan(1e-12);
    }
  });

  it('passes the verification', () => {
    expect(verifyLu(LU2, result, 1e-6).overall.ok).toBe(true);
  });
});

describe('LU-3 and LU-4 · exercises', () => {
  it.each([
    [
      'LU-3',
      [
        [-3, 2, 1],
        [-6, 7, 0],
        [6, -7, -1],
      ],
      [-8, -3, 5],
      [4, 3, -2],
    ],
    [
      'LU-4',
      [
        [3, -1, 3],
        [-6, 6, -7],
        [9, 13, 3],
      ],
      [1, -3, 5],
      [3, -1, -3],
    ],
  ])('%s gives the solution of the document', (_, A, b, expected) => {
    const { x } = luSolve({ A, b }).solution;
    x.forEach((value, i) => {
      expect(value).toBeCloseTo(expected[i], 12);
    });
  });
});

describe('luSolve', () => {
  it('skips an operation with λ = 0 and leaves L_{q,p} = 0', () => {
    const result = luSolve({
      A: [
        [2, 1],
        [0, 3],
      ],
      b: [3, 3],
    });
    expect(result.steps).toEqual([]);
    expect(result.solution.L).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(result.solution.x).toEqual([1, 1]);
  });

  it('throws a clear error on a zero pivot if called without validating', () => {
    expect(() =>
      luSolve({
        A: [
          [0, 1],
          [1, 1],
        ],
        b: [1, 2],
      }),
    ).toThrow('El pivote de la fila 1 es 0');
  });
});

describe('validateLu', () => {
  it('accepts LU-2', () => {
    expect(validateLu({ ...LU2, tol: 1e-6 })).toEqual({
      ok: true,
      errors: [],
      warnings: [],
    });
  });

  it('rejects a zero pivot, saying the row and which row to swap', () => {
    const result = validateLu({
      A: [
        [1, 2, 3],
        [2, 4, 1],
        [1, 1, 1],
      ],
      b: [1, 2, 3],
      tol: 1e-6,
    });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toBe(
      'El pivote u₂₂ es 0 en la fila 2: LU sin pivoteo no puede continuar, porque habría que dividir entre 0. Intercambia la fila 2 con la fila 3 y vuelve a intentarlo.',
    );
  });

  it('says that A is singular when no row below can help', () => {
    const result = validateLu({
      A: [
        [1, 2],
        [2, 4],
      ],
      b: [1, 2],
      tol: 1e-6,
    });
    expect(result.errors[0]).toContain('A es singular (det(A) = 0)');
    expect(
      findZeroPivot([
        [1, 2],
        [2, 4],
      ]),
    ).toEqual({ row: 1, value: 0, swapWith: null });
  });

  it('rejects a bad shape, non-finite values and a bad tolerance', () => {
    const result = validateLu({
      A: [[1, 2], [3]],
      b: [1],
      tol: 0,
    });
    expect(result.errors).toEqual([
      'La tolerancia debe ser mayor que 0.',
      'A debe ser cuadrada: la fila 2 tiene 1 elemento y A tiene 2 filas.',
      'b debe tener 2 elementos, pero tiene 1 elemento.',
    ]);
    expect(
      validateLu({
        A: [
          [1, Number.NaN],
          [0, 1],
        ],
        b: [1, Number.POSITIVE_INFINITY],
        tol: 1e-6,
      }).errors,
    ).toEqual([
      'El elemento de A en la fila 1, columna 2 no es un número finito.',
      'El elemento 2 de b no es un número finito.',
    ]);
  });

  it('warns about a pivot that is almost 0', () => {
    const result = validateLu({
      A: [
        [1e-10, 1],
        [1, 1],
      ],
      b: [1, 2],
      tol: 1e-6,
    });
    expect(result.ok).toBe(true);
    expect(result.warnings[0]).toContain('es casi 0');
  });
});

describe('verifyLu', () => {
  it('fails the solution check when x is wrong', () => {
    const result = luSolve(LU2);
    const wrong = {
      ...result,
      solution: { ...result.solution, x: [4, 2, 1.01] },
    };
    const verification = verifyLu(LU2, wrong, 1e-6);
    expect(verification.factorization.ok).toBe(true);
    expect(verification.solution.ok).toBe(false);
    expect(verification.solution.residual).toBeCloseTo(0.02, 12);
    expect(verification.overall).toEqual({
      ok: false,
      residual: verification.solution.residual,
      tolerance: 1e-6,
    });
  });
});

describe('rounding as in class (HU-31)', () => {
  const A = [
    [3, 1, 2],
    [1, 4, 1],
    [2, 1, 5],
  ];
  const b = [6, 6, 8];

  it('rounds every intermediate result to n decimals', () => {
    const { solution, steps } = luSolve(
      { A, b },
      { rounding: { enabled: true, decimals: 4 } },
    );
    expect(steps[0].lambda).toBe(-0.3333);
    const values = [
      ...solution.L.flat(),
      ...solution.U.flat(),
      ...solution.y,
      ...solution.x,
      ...steps.flatMap((step) => [...step.matrix.flat(), ...step.rhs]),
    ];
    expect(values.every((value) => hasDecimals(value, 4))).toBe(true);
  });

  it('stays close to the exact result', () => {
    const exact = luSolve({ A, b }).solution.x;
    const rounded = luSolve(
      { A, b },
      { rounding: { enabled: true, decimals: 4 } },
    ).solution.x;
    rounded.forEach((value, i) => {
      expect(Math.abs(value - exact[i])).toBeLessThan(1e-3);
    });
  });
});

describe('property', () => {
  it('for a diagonally dominant A: L·U = A and Ax = b with residual < 1e-9', () => {
    const entry = fc.double({ min: -10, max: 10, noNaN: true });
    const system = fc.integer({ min: 2, max: 6 }).chain((n) =>
      fc.record({
        A: fc
          .tuple(
            fc.array(fc.array(entry, { minLength: n, maxLength: n }), {
              minLength: n,
              maxLength: n,
            }),
            fc.array(fc.boolean(), { minLength: n, maxLength: n }),
          )
          .map(([M, negative]) =>
            M.map((row, i) => {
              const offDiagonal = row.reduce(
                (sum, a, j) => (j === i ? sum : sum + Math.abs(a)),
                0,
              );
              return row.map((a, j) => {
                if (j !== i) return a;
                return negative[i] ? -(offDiagonal + 1) : offDiagonal + 1;
              });
            }),
          ),
        b: fc.array(entry, { minLength: n, maxLength: n }),
      }),
    );
    fc.assert(
      fc.property(system, (s) => {
        expect(validateLu({ ...s, tol: 1e-9 }).ok).toBe(true);
        const result = luSolve(s);
        const { L, U, x } = result.solution;
        expect(normInfMatrix(subMat(matMul(L, U), s.A))).toBeLessThan(1e-9);
        expect(residual(s.A, x, s.b)).toBeLessThan(1e-9);
        expect(verifyLu(s, result, 1e-9).overall.ok).toBe(true);
      }),
    );
  });
});
