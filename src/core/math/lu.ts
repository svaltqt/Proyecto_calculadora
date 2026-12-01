import { latexNumber } from '@/core/latex';
import {
  backwardSubstitution,
  cloneMatrix,
  forwardSubstitution,
  identity,
} from '@/core/math/matrix';
import { makeRounder, type RoundingOptions } from '@/core/math/rounding';
import type {
  LinearSystem,
  Matrix,
  MethodResult,
  SubstitutionStep,
  Vector,
} from '@/core/types';

/** One row operation of the elimination, in the course notation. */
export interface LuStep {
  /** 1-based number of the operation. */
  index: number;
  /** p, 0-based: the pivot row f_p. */
  pivotRow: number;
  /** q, 0-based: the row that changes, f_q += λ·f_p. */
  targetRow: number;
  lambda: number;
  /** L_{q,p} = −λ (Doolittle). */
  multiplier: number;
  /** LaTeX of the operation, e.g. f_{2} \mathrel{+}= 2\, f_{1}. */
  operation: string;
  /** The working matrix after the operation (it becomes U). */
  matrix: Matrix;
  /** b after the same operation; the system matrix·x = rhs has the same solution. */
  rhs: Vector;
  /** "Una sola matriz": U on and above the diagonal, multipliers of L below. */
  combined: Matrix;
  /** Cells of [matrix | rhs] that changed, 0-based; column n is rhs. */
  changed: [number, number][];
}

export interface LuSolution {
  L: Matrix;
  U: Matrix;
  /** Ly = b */
  y: Vector;
  /** Ux = y */
  x: Vector;
  /** det(A) = ∏ uᵢᵢ */
  det: number;
  forward: SubstitutionStep[];
  backward: SubstitutionStep[];
}

export interface LuOptions {
  rounding?: RoundingOptions;
}

/** λ as written in the operation: 1 → "", −1 → "-", 0.333333… → 0.333333. */
function coefficient(lambda: number): string {
  if (lambda === 1) return '';
  if (lambda === -1) return '-';
  return `${latexNumber(Number(lambda.toPrecision(6)))}\\, `;
}

export function operationTex(q: number, p: number, lambda: number): string {
  return `f_{${q + 1}} \\mathrel{+}= ${coefficient(lambda)}f_{${p + 1}}`;
}

/**
 * Doolittle LU without pivoting (ones on the diagonal of L), as in the
 * course: for each pivot row p and each row q below it, f_q += λ·f_p with
 * λ = −a_qp / a_pp, and L_{q,p} = −λ. Operations with λ = 0 are skipped.
 * Then Ly = b and Ux = y term by term. Expects input checked by validateLu;
 * a zero pivot throws an Error with a message.
 */
export function luSolve(
  { A, b }: LinearSystem,
  { rounding }: LuOptions = {},
): MethodResult<LuSolution, LuStep> {
  const round = makeRounder(rounding);
  const n = A.length;
  const M = A.map((row) => row.map(round));
  const rhs = b.map(round);
  const L = identity(n);
  // Multipliers known so far, for the one-matrix view.
  const lower: (number | null)[][] = A.map((row) => row.map(() => null));
  const steps: LuStep[] = [];

  const combined = (): Matrix =>
    M.map((row, i) =>
      row.map((value, j) => (j < i ? (lower[i][j] ?? value) : value)),
    );

  for (let p = 0; p < n; p++) {
    const pivot = M[p][p];
    if (pivot === 0) {
      throw new Error(
        `El pivote de la fila ${p + 1} es 0: LU sin pivoteo no puede continuar. Intercambia la fila ${p + 1} con una fila de abajo.`,
      );
    }
    for (let q = p + 1; q < n; q++) {
      const lambda = round(-M[q][p] / pivot);
      const multiplier = lambda === 0 ? 0 : -lambda;
      L[q][p] = multiplier;
      lower[q][p] = multiplier;
      if (lambda === 0) continue;

      const changed: [number, number][] = [];
      // The entry under the pivot is eliminated by construction.
      M[q][p] = 0;
      changed.push([q, p]);
      for (let j = p + 1; j < n; j++) {
        M[q][j] = round(M[q][j] + round(lambda * M[p][j]));
        changed.push([q, j]);
      }
      rhs[q] = round(rhs[q] + round(lambda * rhs[p]));
      changed.push([q, n]);

      steps.push({
        index: steps.length + 1,
        pivotRow: p,
        targetRow: q,
        lambda,
        multiplier,
        operation: operationTex(q, p, lambda),
        matrix: cloneMatrix(M),
        rhs: [...rhs],
        combined: combined(),
        changed,
      });
    }
  }

  const U = M.map((row, i) => row.map((value, j) => (j < i ? 0 : value)));
  const forward = forwardSubstitution(L, b.map(round), round);
  const backward = backwardSubstitution(U, forward.solution, round);
  const det = U.reduce((product, row, i) => round(product * row[i]), 1);

  return {
    solution: {
      L,
      U,
      y: forward.solution,
      x: backward.solution,
      det,
      forward: forward.steps,
      backward: backward.steps,
    },
    steps,
    warnings: [],
    converged: true,
    iterations: steps.length,
  };
}
