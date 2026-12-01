import type { JacobiResult } from '@/core/math/jacobi';
import { residual } from '@/core/math/matrix';
import type { LinearSystem, Matrix, VerificationResult } from '@/core/types';

/**
 * ε for ‖Ax − b‖∞ < ε (HU-19), from the tolerance of the stopping rule.
 * For Jacobi, A x⁽ᵏ⁾ − b = D (x⁽ᵏ⁾ − x⁽ᵏ⁺¹⁾), so once the steps are below
 * tol and keep shrinking, the residual is below max|aᵢᵢ|·tol.
 */
export function jacobiEpsilon(A: Matrix, tol: number): number {
  const maxDiagonal = A.reduce(
    (max, row, i) => Math.max(max, Math.abs(row[i])),
    0,
  );
  return Math.max(1, maxDiagonal) * tol;
}

/** HU-19: the last iterate solves the system, ‖Ax − b‖∞ < ε. */
export function verifyJacobi(
  { A, b }: LinearSystem,
  result: JacobiResult,
  epsilon: number,
): VerificationResult {
  const value = residual(A, result.solution.x, b);
  return {
    ok: Number.isFinite(value) && value < epsilon,
    residual: value,
    tolerance: epsilon,
  };
}
