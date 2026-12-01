import { formatCompact } from '@/core/format';
import { normInfVector, subVec } from '@/core/math/matrix';
import { makeRounder, type RoundingOptions } from '@/core/math/rounding';
import type { LinearSystem, MethodResult, Vector } from '@/core/types';

/** One iteration of Gauss-Seidel/SOR. */
export interface SorStep {
  k: number;
  /** x⁽ᵏ⁾ */
  x: Vector;
  /** max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| = ‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞; null for k = 0. */
  error: number | null;
  /**
   * Σ_{j<i} aᵢⱼ xⱼ⁽ᵏ⁾ + Σ_{j>i} aᵢⱼ xⱼ⁽ᵏ⁻¹⁾ for each component (empty for
   * k = 0). Shown in the step explanation.
   */
  sums: number[];
  /**
   * Gauss-Seidel value of each component before relaxing,
   * x̃ᵢ = (bᵢ − sumᵢ) / aᵢᵢ; xᵢ⁽ᵏ⁾ = (1 − ω) xᵢ⁽ᵏ⁻¹⁾ + ω x̃ᵢ (empty for k = 0).
   */
  gaussSeidel: number[];
  /**
   * The point after updating each coordinate, one at a time (HU-21):
   * substeps[i] has components 0…i from x⁽ᵏ⁾ and the rest from x⁽ᵏ⁻¹⁾,
   * so substeps[n − 1] = x⁽ᵏ⁾. Empty for k = 0.
   */
  substeps: Vector[];
}

export interface SorSolution {
  /** The last iterate. */
  x: Vector;
  omega: number;
}

export interface SorOptions {
  /** Initial point x⁽⁰⁾. */
  x0: Vector;
  tol: number;
  maxIter: number;
  /** Relaxation factor; 1 is Gauss-Seidel. */
  omega: number;
  rounding?: RoundingOptions;
}

export type SorResult = MethodResult<SorSolution, SorStep>;

/**
 * Gauss-Seidel/SOR as in the course: each component uses the values of
 * x⁽ᵏ⁾ already computed in this iteration,
 *   xᵢ⁽ᵏ⁾ = (1 − ω) xᵢ⁽ᵏ⁻¹⁾ + (ω / aᵢᵢ) [bᵢ − Σ_{j<i} aᵢⱼ xⱼ⁽ᵏ⁾ − Σ_{j>i} aᵢⱼ xⱼ⁽ᵏ⁻¹⁾].
 * It is computed as x̃ᵢ = [bᵢ − …] / aᵢᵢ and then (1 − ω) xᵢ⁽ᵏ⁻¹⁾ + ω x̃ᵢ; with
 * ω = 1 the relaxation is skipped, so the result is exactly Gauss-Seidel.
 * The stopping rule is the one of Jacobi: max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ≤ tol, or
 * maxIter iterations. With rounding (HU-31) every intermediate result is
 * rounded to n decimals. Expects input checked by validateSor.
 */
export function sor(
  { A, b }: LinearSystem,
  { x0, tol, maxIter, omega, rounding }: SorOptions,
): SorResult {
  const round = makeRounder(rounding);
  const relax = (previous: number, gaussSeidel: number) =>
    omega === 1
      ? gaussSeidel
      : round(round((1 - omega) * previous) + round(omega * gaussSeidel));
  const n = A.length;
  let x = x0.map(round);
  const steps: SorStep[] = [
    { k: 0, x, error: null, sums: [], gaussSeidel: [], substeps: [] },
  ];
  const warnings: string[] = [];
  let converged = false;

  for (let k = 1; k <= maxIter; k++) {
    const next = [...x];
    const sums: number[] = [];
    const gaussSeidel: number[] = [];
    const substeps: Vector[] = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        // next[j] is xⱼ⁽ᵏ⁾ for j < i and still xⱼ⁽ᵏ⁻¹⁾ for j > i.
        if (j !== i) sum = round(sum + round(A[i][j] * next[j]));
      }
      const value = round(round(b[i] - sum) / A[i][i]);
      sums.push(sum);
      gaussSeidel.push(value);
      next[i] = relax(x[i], value);
      substeps.push([...next]);
    }
    const error = round(normInfVector(subVec(next, x)));
    x = next;
    steps.push({ k, x, error, sums, gaussSeidel, substeps });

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
    solution: { x: last.x, omega },
    steps,
    warnings,
    converged,
    iterations: last.k,
  };
}
