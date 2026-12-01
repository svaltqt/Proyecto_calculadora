import type {
  DiagonalDominance,
  Matrix,
  SubstitutionResult,
  SubstitutionStep,
  Vector,
} from '@/core/types';

/** Returns [rows, cols]; throws if the rows have different lengths. */
function dimensions(A: Matrix, name = 'A'): [number, number] {
  const rows = A.length;
  const cols = rows === 0 ? 0 : A[0].length;
  for (let i = 1; i < rows; i++) {
    if (A[i].length !== cols) {
      throw new Error(
        `La matriz ${name} no es rectangular: la fila 1 tiene ${cols} columnas y la fila ${i + 1} tiene ${A[i].length}.`,
      );
    }
  }
  return [rows, cols];
}

function assertSquare(A: Matrix, name: string): number {
  const [rows, cols] = dimensions(A, name);
  if (rows !== cols) {
    throw new Error(
      `La matriz ${name} debe ser cuadrada, pero es de ${rows}×${cols}.`,
    );
  }
  return rows;
}

function assertSize(n: number, name: string): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(
      `${name} debe ser un entero mayor o igual que 0, pero es ${n}.`,
    );
  }
}

/** Formats a number for a LaTeX formula: up to 6 significant digits. */
function fmt(x: number): string {
  return Number.isInteger(x) ? String(x) : String(Number(x.toPrecision(6)));
}

export function identity(n: number): Matrix {
  assertSize(n, 'El tamaño n');
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );
}

export function zeros(n: number, m: number): Matrix {
  assertSize(n, 'El número de filas');
  assertSize(m, 'El número de columnas');
  return Array.from({ length: n }, () => new Array<number>(m).fill(0));
}

export function cloneMatrix(A: Matrix): Matrix {
  return A.map((row) => [...row]);
}

export function normInfVector(v: Vector): number {
  return v.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
}

/** Maximum absolute row sum. */
export function normInfMatrix(A: Matrix): number {
  dimensions(A);
  return A.reduce(
    (max, row) =>
      Math.max(
        max,
        row.reduce((sum, x) => sum + Math.abs(x), 0),
      ),
    0,
  );
}

export function matMul(A: Matrix, B: Matrix): Matrix {
  const [n, k] = dimensions(A, 'A');
  const [kB, m] = dimensions(B, 'B');
  if (k !== kB) {
    throw new Error(
      `No se puede multiplicar A (${n}×${k}) por B (${kB}×${m}): las columnas de A deben ser igual a las filas de B.`,
    );
  }
  const C = zeros(n, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (let p = 0; p < k; p++) sum += A[i][p] * B[p][j];
      C[i][j] = sum;
    }
  }
  return C;
}

export function matVec(A: Matrix, x: Vector): Vector {
  const [n, m] = dimensions(A, 'A');
  if (x.length !== m) {
    throw new Error(
      `No se puede multiplicar A (${n}×${m}) por un vector de longitud ${x.length}: deben coincidir.`,
    );
  }
  return A.map((row) => row.reduce((sum, a, j) => sum + a * x[j], 0));
}

export function subVec(a: Vector, b: Vector): Vector {
  if (a.length !== b.length) {
    throw new Error(
      `No se pueden restar vectores de longitudes distintas (${a.length} y ${b.length}).`,
    );
  }
  return a.map((x, i) => x - b[i]);
}

export function subMat(A: Matrix, B: Matrix): Matrix {
  const [n, m] = dimensions(A, 'A');
  const [nB, mB] = dimensions(B, 'B');
  if (n !== nB || m !== mB) {
    throw new Error(
      `No se pueden restar matrices de dimensiones distintas (${n}×${m} y ${nB}×${mB}).`,
    );
  }
  return A.map((row, i) => row.map((a, j) => a - B[i][j]));
}

/** ‖Ax − b‖∞ */
export function residual(A: Matrix, x: Vector, b: Vector): number {
  const Ax = matVec(A, x);
  if (b.length !== Ax.length) {
    throw new Error(
      `El vector b tiene longitud ${b.length}, pero A tiene ${Ax.length} filas.`,
    );
  }
  return normInfVector(subVec(Ax, b));
}

/**
 * Builds the LaTeX for one substitution step, e.g.
 * y_{2} = \frac{5 - (0.5)(2)}{2} = 2
 */
function substitutionFormula(
  variable: string,
  i: number,
  rhs: number,
  terms: [number, number][],
  pivot: number,
  value: number,
): string {
  const numerator =
    fmt(rhs) +
    terms.map(([coef, known]) => ` - (${fmt(coef)})(${fmt(known)})`).join('');
  const lhs = `${variable}_{${i + 1}}`;
  if (pivot === 1) {
    return terms.length === 0
      ? `${lhs} = ${fmt(value)}`
      : `${lhs} = ${numerator} = ${fmt(value)}`;
  }
  return `${lhs} = \\frac{${numerator}}{${fmt(pivot)}} = ${fmt(value)}`;
}

function assertSystem(T: Matrix, rhs: Vector, name: string): number {
  const n = assertSquare(T, name);
  if (rhs.length !== n) {
    throw new Error(
      `El vector del lado derecho tiene longitud ${rhs.length}, pero ${name} es de ${n}×${n}.`,
    );
  }
  return n;
}

function assertPivot(pivot: number, i: number, name: string): void {
  if (pivot === 0) {
    throw new Error(
      `No se puede despejar: el elemento diagonal de ${name} en la fila ${i + 1} es 0.`,
    );
  }
}

/**
 * Solves Ly = b using only the lower triangle of L. `round` is applied to
 * every intermediate result (HU-31); by default nothing is rounded.
 */
export function forwardSubstitution(
  L: Matrix,
  b: Vector,
  round: (x: number) => number = (x) => x,
): SubstitutionResult {
  const n = assertSystem(L, b, 'L');
  const y = new Array<number>(n).fill(0);
  const steps: SubstitutionStep[] = [];
  for (let i = 0; i < n; i++) {
    const pivot = L[i][i];
    assertPivot(pivot, i, 'L');
    const terms: [number, number][] = [];
    let sum = 0;
    for (let j = 0; j < i; j++) {
      terms.push([L[i][j], y[j]]);
      sum = round(sum + round(L[i][j] * y[j]));
    }
    y[i] = round(round(b[i] - sum) / pivot);
    steps.push({
      index: i,
      formula: substitutionFormula('y', i, b[i], terms, pivot, y[i]),
      value: y[i],
    });
  }
  return { solution: y, steps };
}

/**
 * Solves Ux = y using only the upper triangle of U. Steps go from the last
 * row up. `round` is applied to every intermediate result (HU-31).
 */
export function backwardSubstitution(
  U: Matrix,
  y: Vector,
  round: (x: number) => number = (x) => x,
): SubstitutionResult {
  const n = assertSystem(U, y, 'U');
  const x = new Array<number>(n).fill(0);
  const steps: SubstitutionStep[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const pivot = U[i][i];
    assertPivot(pivot, i, 'U');
    const terms: [number, number][] = [];
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      terms.push([U[i][j], x[j]]);
      sum = round(sum + round(U[i][j] * x[j]));
    }
    x[i] = round(round(y[i] - sum) / pivot);
    steps.push({
      index: i,
      formula: substitutionFormula('x', i, y[i], terms, pivot, x[i]),
      value: x[i],
    });
  }
  return { solution: x, steps };
}

/** A is strictly diagonally dominant when |a_ii| > sum of |a_ij|, j != i, for every row. */
export function isStrictlyDiagonallyDominant(A: Matrix): DiagonalDominance {
  assertSquare(A, 'A');
  const failingRows: number[] = [];
  A.forEach((row, i) => {
    const offDiagonal = row.reduce(
      (sum, a, j) => (j === i ? sum : sum + Math.abs(a)),
      0,
    );
    if (Math.abs(row[i]) <= offDiagonal) failingRows.push(i);
  });
  return { dominant: failingRows.length === 0, failingRows };
}
