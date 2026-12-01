import { residual } from '@/core/math/matrix';
import type { SorResult } from '@/core/math/sor';
import type { LinearSystem, Matrix, VerificationResult } from '@/core/types';
import { jacobiEpsilon } from '@/core/verifiers/jacobi';

/** ε of HU-23: the same as Jacobi, max(1, max|aᵢᵢ|)·tol. */
export function sorEpsilon(A: Matrix, tol: number): number {
  return jacobiEpsilon(A, tol);
}

/** HU-23: the last iterate solves the system, ‖Ax − b‖∞ < ε. */
export function verifySor(
  { A, b }: LinearSystem,
  result: SorResult,
  epsilon: number,
): VerificationResult {
  const value = residual(A, result.solution.x, b);
  return {
    ok: Number.isFinite(value) && value < epsilon,
    residual: value,
    tolerance: epsilon,
  };
}
