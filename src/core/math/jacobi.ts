import { formatCompact } from '@/core/format';
import { normInfVector, subVec } from '@/core/math/matrix';
import { makeRounder, type RoundingOptions } from '@/core/math/rounding';
import type {
  IterationColumn,
  IterationRow,
  LinearSystem,
  Matrix,
  MethodResult,
  Vector,
} from '@/core/types';
import { variableLabel } from '@/core/variables';

/** One row of the iteration table. */
export interface JacobiStep {
  k: number;
  /** x⁽ᵏ⁾ */
  x: Vector;
  /** max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| = ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞; null for k = 0. */
  error: number | null;
  /**
   * Σ_{j≠i} aᵢⱼ xⱼ⁽ᵏ⁻¹⁾ for each component, as used to compute x⁽ᵏ⁾
   * (empty for k = 0). Shown in the step explanation.
   */
  sums: number[];
}

export interface JacobiSolution {
  /** The last iterate. */
  x: Vector;
  /** Course form D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B. */
  D: Matrix;
  DminusA: Matrix;
}

export interface JacobiOptions {
  /** Initial point x⁽⁰⁾. */
  x0: Vector;
  tol: number;
  maxIter: number;
  rounding?: RoundingOptions;
}

export type JacobiResult = MethodResult<JacobiSolution, JacobiStep>;

/** D (the diagonal of A) and D − A, for D X⁽ᵏ⁺¹⁾ = (D − A) X⁽ᵏ⁾ + B. */
export function jacobiCourseForm(A: Matrix): { D: Matrix; DminusA: Matrix } {
  const D = A.map((row, i) => row.map((a, j) => (i === j ? a : 0)));
  const DminusA = A.map((row, i) =>
    row.map((a, j) => (i === j ? 0 : a === 0 ? 0 : -a)),
  );
  return { D, DminusA };
}

/**
 * Jacobi as in the course: every component of x⁽ᵏ⁾ uses only x⁽ᵏ⁻¹⁾,
 *   xᵢ⁽ᵏ⁾ = (bᵢ − Σ_{j≠i} aᵢⱼ xⱼ⁽ᵏ⁻¹⁾) / aᵢᵢ,
 * which is D X⁽ᵏ⁾ = (D − A) X⁽ᵏ⁻¹⁾ + B. It stops when
 * max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ≤ tol or after maxIter iterations. With rounding
 * (HU-31) every intermediate result is rounded to n decimals.
 * Expects input checked by validateJacobi (no zero on the diagonal).
 */
export function jacobi(
  { A, b }: LinearSystem,
  { x0, tol, maxIter, rounding }: JacobiOptions,
): JacobiResult {
  const round = makeRounder(rounding);
  const n = A.length;
  let x = x0.map(round);
  const steps: JacobiStep[] = [{ k: 0, x, error: null, sums: [] }];
  const warnings: string[] = [];
  let converged = false;

  for (let k = 1; k <= maxIter; k++) {
    const sums = new Array<number>(n).fill(0);
    const next = A.map((row, i) => {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (j !== i) sum = round(sum + round(row[j] * x[j]));
      }
      sums[i] = sum;
      return round(round(b[i] - sum) / row[i]);
    });
    const error = round(normInfVector(subVec(next, x)));
    x = next;
    steps.push({ k, x, error, sums });

    if (!Number.isFinite(error) || !x.every(Number.isFinite)) {
      warnings.push(
        `No convergió: los valores se desbordaron en la iteración ${k}, así que el método diverge con este sistema.`,
      );
      break;
    }
    if (error <= tol) {
      converged = true;
      break;
    }
  }

  const last = steps[steps.length - 1];
  if (!converged && warnings.length === 0) {
    warnings.push(
      `No convergió: tras ${maxIter} ${maxIter === 1 ? 'iteración' : 'iteraciones'} el error ${formatCompact(last.error ?? Number.NaN)} sigue siendo mayor que tol = ${formatCompact(tol)}.`,
    );
  }

  return {
    solution: { x: last.x, ...jacobiCourseForm(A) },
    steps,
    warnings,
    converged,
    iterations: last.k,
  };
}

/** Columns x₁ … xₙ (or x, y, z) of the iteration table. */
export function jacobiColumns(names: string[]): IterationColumn[] {
  return names.map((name) => ({
    key: name,
    label: `${variableLabel(name)}⁽ᵏ⁾`,
  }));
}

/**
 * Rows of the iteration table (HU-17): k, each component and the error.
 * Also used by Gauss-Seidel/SOR, whose steps have the same fields.
 */
export function jacobiRows(
  steps: Pick<JacobiStep, 'k' | 'x' | 'error'>[],
  names: string[],
): IterationRow[] {
  return steps.map((step) => ({
    k: step.k,
    values: Object.fromEntries(names.map((name, i) => [name, step.x[i]])),
    error: step.error,
  }));
}
