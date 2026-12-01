import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  backwardSubstitution,
  cloneMatrix,
  forwardSubstitution,
  identity,
  isStrictlyDiagonallyDominant,
  matMul,
  matVec,
  normInfMatrix,
  normInfVector,
  residual,
  subMat,
  subVec,
  zeros,
} from '@/core/math/matrix';
import type { Matrix } from '@/core/types';

const sizedMatrix = (
  rows: number,
  cols: number,
  entry: fc.Arbitrary<number>,
): fc.Arbitrary<Matrix> =>
  fc.array(fc.array(entry, { minLength: cols, maxLength: cols }), {
    minLength: rows,
    maxLength: rows,
  });

const bounded = (max: number) =>
  fc.double({ min: -max, max, noNaN: true, noDefaultInfinity: true });

/** |d| in [1, 10] with either sign. */
const diagonalEntry = fc
  .tuple(fc.double({ min: 1, max: 10, noNaN: true }), fc.boolean())
  .map(([magnitude, negative]) => (negative ? -magnitude : magnitude));

/** Triangular n×n system: off-diagonal in [-2, 2], |diagonal| >= 1, b in [-10, 10]. */
const triangularSystem = (lower: boolean) =>
  fc.integer({ min: 1, max: 6 }).chain((n) =>
    fc
      .tuple(
        sizedMatrix(n, n, bounded(2)),
        fc.array(diagonalEntry, { minLength: n, maxLength: n }),
        fc.array(bounded(10), { minLength: n, maxLength: n }),
      )
      .map(([M, diagonal, b]) => {
        const T = M.map((row, i) =>
          row.map((a, j) => {
            if (i === j) return diagonal[i];
            return (lower ? j < i : j > i) ? a : 0;
          }),
        );
        return { T, b };
      }),
  );

describe('identity, zeros and cloneMatrix', () => {
  it('builds the identity', () => {
    expect(identity(3)).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(identity(0)).toEqual([]);
  });

  it('builds a zero matrix of n×m', () => {
    expect(zeros(2, 3)).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
  });

  it('rejects invalid sizes', () => {
    expect(() => identity(-1)).toThrow('El tamaño n debe ser un entero');
    expect(() => zeros(2, 1.5)).toThrow('El número de columnas');
  });

  it('clones without sharing rows', () => {
    const A = [
      [1, 2],
      [3, 4],
    ];
    const B = cloneMatrix(A);
    B[0][0] = 99;
    expect(A[0][0]).toBe(1);
    expect(B).toEqual([
      [99, 2],
      [3, 4],
    ]);
  });
});

describe('norms', () => {
  it('computes the infinity norm of a vector', () => {
    expect(normInfVector([1, -3, 2])).toBe(3);
    expect(normInfVector([])).toBe(0);
  });

  it('computes the infinity norm of a matrix as the max row sum', () => {
    expect(
      normInfMatrix([
        [1, -2],
        [3, 4],
      ]),
    ).toBe(7);
  });

  it('rejects a ragged matrix', () => {
    expect(() => normInfMatrix([[1, 2], [3]])).toThrow('no es rectangular');
  });
});

describe('matMul and matVec', () => {
  it('multiplies two matrices', () => {
    expect(
      matMul(
        [
          [1, 2, 3],
          [4, 5, 6],
        ],
        [
          [7, 8],
          [9, 10],
          [11, 12],
        ],
      ),
    ).toEqual([
      [58, 64],
      [139, 154],
    ]);
  });

  it('rejects incompatible matrices', () => {
    expect(() => matMul([[1, 2]], [[1, 2]])).toThrow(
      'No se puede multiplicar A (1×2) por B (1×2)',
    );
  });

  it('multiplies a matrix by a vector', () => {
    expect(
      matVec(
        [
          [2, 1],
          [1, 3],
        ],
        [1, 2],
      ),
    ).toEqual([4, 7]);
  });

  it('rejects a vector of the wrong length', () => {
    expect(() => matVec([[1, 2]], [1])).toThrow('deben coincidir');
  });
});

describe('subVec and subMat', () => {
  it('subtracts vectors', () => {
    expect(subVec([5, 3], [1, 4])).toEqual([4, -1]);
    expect(() => subVec([1], [1, 2])).toThrow('longitudes distintas (1 y 2)');
  });

  it('subtracts matrices', () => {
    expect(
      subMat(
        [
          [5, 6],
          [7, 8],
        ],
        [
          [1, 2],
          [3, 4],
        ],
      ),
    ).toEqual([
      [4, 4],
      [4, 4],
    ]);
    expect(() => subMat([[1, 2]], [[1], [2]])).toThrow(
      'dimensiones distintas (1×2 y 2×1)',
    );
  });
});

describe('residual', () => {
  const A = [
    [4, -1],
    [-1, 3],
  ];

  it('is 0 for the exact solution', () => {
    expect(residual(A, [1, 1], [3, 2])).toBe(0);
  });

  it('is ‖Ax − b‖∞ otherwise', () => {
    // Ax = [4, -1], Ax - b = [1, -3]
    expect(residual(A, [1, 0], [3, 2])).toBe(3);
  });

  it('rejects b of the wrong length', () => {
    expect(() => residual(A, [1, 1], [3])).toThrow(
      'El vector b tiene longitud 1',
    );
  });
});

describe('forwardSubstitution', () => {
  it('solves Ly = b and records each step', () => {
    const { solution, steps } = forwardSubstitution(
      [
        [2, 0],
        [0.5, 1],
      ],
      [4, 5],
    );
    expect(solution).toEqual([2, 4]);
    expect(steps).toEqual([
      { index: 0, formula: 'y_{1} = \\frac{4}{2} = 2', value: 2 },
      { index: 1, formula: 'y_{2} = 5 - (0.5)(2) = 4', value: 4 },
    ]);
  });

  it('rejects a zero on the diagonal', () => {
    expect(() =>
      forwardSubstitution(
        [
          [1, 0],
          [2, 0],
        ],
        [1, 1],
      ),
    ).toThrow('el elemento diagonal de L en la fila 2 es 0');
  });

  it('rejects a non-square L and a b of the wrong length', () => {
    expect(() => forwardSubstitution([[1, 0]], [1])).toThrow(
      'La matriz L debe ser cuadrada, pero es de 1×2',
    );
    expect(() => forwardSubstitution([[1]], [1, 2])).toThrow(
      'tiene longitud 2, pero L es de 1×1',
    );
  });
});

describe('backwardSubstitution', () => {
  it('solves Ux = y from the last row up', () => {
    const { solution, steps } = backwardSubstitution(
      [
        [2, 1],
        [0, 4],
      ],
      [5, 8],
    );
    expect(solution).toEqual([1.5, 2]);
    expect(steps).toEqual([
      { index: 1, formula: 'x_{2} = \\frac{8}{4} = 2', value: 2 },
      { index: 0, formula: 'x_{1} = \\frac{5 - (1)(2)}{2} = 1.5', value: 1.5 },
    ]);
  });

  it('rejects a zero on the diagonal', () => {
    expect(() =>
      backwardSubstitution(
        [
          [0, 1],
          [0, 1],
        ],
        [1, 1],
      ),
    ).toThrow('el elemento diagonal de U en la fila 1 es 0');
  });
});

describe('isStrictlyDiagonallyDominant', () => {
  it('accepts a dominant matrix', () => {
    expect(
      isStrictlyDiagonallyDominant([
        [4, 1],
        [1, 3],
      ]),
    ).toEqual({ dominant: true, failingRows: [] });
  });

  it('returns the rows that fail, including ties', () => {
    expect(
      isStrictlyDiagonallyDominant([
        [1, 2, 0],
        [1, 5, 1],
        [2, 2, 4],
      ]),
    ).toEqual({ dominant: false, failingRows: [0, 2] });
  });

  it('rejects a non-square matrix', () => {
    expect(() => isStrictlyDiagonallyDominant([[1, 2]])).toThrow(
      'debe ser cuadrada',
    );
  });
});

describe('properties', () => {
  it('matMul with the identity returns A', () => {
    const matrix = fc
      .tuple(fc.integer({ min: 1, max: 6 }), fc.integer({ min: 1, max: 6 }))
      .chain(([n, m]) =>
        sizedMatrix(n, m, fc.integer({ min: -1000, max: 1000 })),
      );
    fc.assert(
      fc.property(matrix, (A) => {
        expect(matMul(A, identity(A[0].length))).toEqual(A);
        expect(matMul(identity(A.length), A)).toEqual(A);
      }),
    );
  });

  it('forwardSubstitution solves lower triangular systems', () => {
    fc.assert(
      fc.property(triangularSystem(true), ({ T, b }) => {
        const { solution } = forwardSubstitution(T, b);
        expect(residual(T, solution, b)).toBeLessThan(1e-9);
      }),
    );
  });

  it('backwardSubstitution solves upper triangular systems', () => {
    fc.assert(
      fc.property(triangularSystem(false), ({ T, b }) => {
        const { solution } = backwardSubstitution(T, b);
        expect(residual(T, solution, b)).toBeLessThan(1e-9);
      }),
    );
  });

  it('a diagonal equal to the off-diagonal row sum + 1 is strictly dominant', () => {
    const dominant = fc
      .integer({ min: 1, max: 6 })
      .chain((n) => sizedMatrix(n, n, bounded(10)))
      .map((M) =>
        M.map((row, i) => {
          const offDiagonal = row.reduce(
            (sum, a, j) => (j === i ? sum : sum + Math.abs(a)),
            0,
          );
          return row.map((a, j) => (j === i ? offDiagonal + 1 : a));
        }),
      );
    fc.assert(
      fc.property(dominant, (A) => {
        expect(isStrictlyDiagonallyDominant(A)).toEqual({
          dominant: true,
          failingRows: [],
        });
      }),
    );
  });
});
