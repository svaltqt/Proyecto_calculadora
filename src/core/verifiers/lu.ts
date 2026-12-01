import type { LuSolution, LuStep } from '@/core/math/lu';
import { matMul, normInfMatrix, residual, subMat } from '@/core/math/matrix';
import type {
  LinearSystem,
  MethodResult,
  VerificationResult,
} from '@/core/types';

export interface LuVerification {
  /** ‖LU − A‖∞ < tol */
  factorization: VerificationResult;
  /** ‖Ax − b‖∞ < tol */
  solution: VerificationResult;
  /** Both pass; the residual is the larger of the two. */
  overall: VerificationResult;
}

/** HU-16: checks the factorization and the solution against the tolerance. */
export function verifyLu(
  { A, b }: LinearSystem,
  result: MethodResult<LuSolution, LuStep>,
  tolerance: number,
): LuVerification {
  const { L, U, x } = result.solution;
  const check = (value: number): VerificationResult => ({
    ok: Number.isFinite(value) && value < tolerance,
    residual: value,
    tolerance,
  });
  const factorization = check(normInfMatrix(subMat(matMul(L, U), A)));
  const solution = check(residual(A, x, b));
  return {
    factorization,
    solution,
    overall: {
      ok: factorization.ok && solution.ok,
      residual: Math.max(factorization.residual, solution.residual),
      tolerance,
    },
  };
}
