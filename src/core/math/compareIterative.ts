import { jacobi } from '@/core/math/jacobi';
import type { RoundingOptions } from '@/core/math/rounding';
import { sor } from '@/core/math/sor';
import type { LinearSystem, Vector } from '@/core/types';
import { PARAM_DEFAULTS } from '@/core/validators/params';

export type IterativeMethod = 'jacobi' | 'gauss-seidel' | 'sor';

/** One row of the summary table of HU-22. */
export interface MethodRun {
  method: IterativeMethod;
  /** E.g. "Jacobi", "Gauss-Seidel" or "SOR (ω = 1.25)". */
  label: string;
  /** ω used; null for Jacobi. */
  omega: number | null;
  converged: boolean;
  iterations: number;
  /** Error per k; null for k = 0. */
  errors: (number | null)[];
  x: Vector;
}

export interface CompareOptions {
  x0: Vector;
  tol: number;
  maxIter: number;
  /** ω chosen for SOR. With ω = 1, SOR would repeat Gauss-Seidel. */
  omega: number;
  rounding?: RoundingOptions;
}

/**
 * ω for the SOR curve: the chosen one, or the default 1.25 when the chosen
 * one is 1, so that the comparison always shows three different methods.
 */
export function comparisonOmega(omega: number): number {
  return omega === 1 ? PARAM_DEFAULTS.omega : omega;
}

/**
 * HU-22: Jacobi, Gauss-Seidel (ω = 1) and SOR on the same system, x⁽⁰⁾, tol
 * and maxIter. Expects input checked by validateSor.
 */
export function compareIterative(
  system: LinearSystem,
  { x0, tol, maxIter, omega, rounding }: CompareOptions,
): MethodRun[] {
  const params = { x0, tol, maxIter, rounding };
  const sorOmega = comparisonOmega(omega);
  const j = jacobi(system, params);
  const gs = sor(system, { ...params, omega: 1 });
  const relaxed = sor(system, { ...params, omega: sorOmega });
  const run = (
    method: IterativeMethod,
    label: string,
    runOmega: number | null,
    result: typeof j | typeof gs,
  ): MethodRun => ({
    method,
    label,
    omega: runOmega,
    converged: result.converged,
    iterations: result.iterations,
    errors: result.steps.map((step) => step.error),
    x: result.solution.x,
  });
  return [
    run('jacobi', 'Jacobi', null, j),
    run('gauss-seidel', 'Gauss-Seidel', 1, gs),
    run('sor', `SOR (ω = ${sorOmega})`, sorOmega, relaxed),
  ];
}
