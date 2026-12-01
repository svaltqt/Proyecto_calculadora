import { normInfMatrix } from '@/core/math/matrix';
import type { NewtonResult } from '@/core/math/newton';
import type { VerificationResult } from '@/core/types';

/**
 * ε for max(|f₁|, |f₂|) < ε (HU-27), from the tolerance of the stopping
 * rule, as Jacobi does with max|aᵢᵢ|·tol. Near the root F(x) ≈ J(x)(x − x*),
 * so a step below tol keeps the residual below ‖J(x*)‖∞·tol; Newton's
 * quadratic convergence usually leaves it far smaller. J is taken at the
 * last point; when it is not available or not finite, ε = tol.
 */
export function newtonEpsilon(result: NewtonResult, tol: number): number {
  const J = result.steps.at(-1)?.J ?? [];
  const finite = J.length > 0 && J.flat().every(Number.isFinite);
  return Math.max(1, finite ? normInfMatrix(J) : 1) * tol;
}

/** HU-27: the last point solves the system, max(|f₁|, |f₂|) < ε. */
export function verifyNewton(
  result: NewtonResult,
  epsilon: number,
): VerificationResult {
  const [f1, f2] = result.solution.F;
  const value = Math.max(Math.abs(f1), Math.abs(f2));
  return {
    ok: Number.isFinite(value) && value < epsilon,
    residual: value,
    tolerance: epsilon,
  };
}
