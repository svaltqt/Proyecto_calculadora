import type { ValidationResult } from '@/core/types';
import {
  type IterativeInput,
  validateIterative,
} from '@/core/validators/jacobi';
import { omegaSchema } from '@/core/validators/params';

/** Input of Gauss-Seidel/SOR: the input of Jacobi plus the relaxation factor. */
export interface SorInput extends IterativeInput {
  /** ω: 1 is Gauss-Seidel; 0 < ω < 2. */
  omega: number;
}

export type RelaxationKind = 'under' | 'gauss-seidel' | 'over';

/** ω < 1 under-relaxes, ω = 1 is Gauss-Seidel and ω > 1 over-relaxes. */
export function relaxationKind(omega: number): RelaxationKind {
  if (omega === 1) return 'gauss-seidel';
  return omega < 1 ? 'under' : 'over';
}

/** Label of the ω indicator (HU-20). */
export const RELAXATION_LABELS: Record<RelaxationKind, string> = {
  under: 'Subrelajación',
  'gauss-seidel': 'Gauss-Seidel',
  over: 'Sobrerrelajación',
};

/** "Gauss-Seidel" when ω = 1 and "SOR" otherwise. */
export function sorMethodName(omega: number): string {
  return omega === 1 ? 'Gauss-Seidel' : 'SOR';
}

/**
 * HU-20: the rules of Jacobi (shape, finite values, tol, maxIter, aᵢᵢ ≠ 0,
 * warning without diagonal dominance, row reordering of HU-30) plus 0 < ω < 2.
 */
export function validateSor(input: SorInput): ValidationResult {
  const omega = omegaSchema.safeParse(input.omega);
  const name = omega.success ? sorMethodName(omega.data) : 'SOR';
  const base = validateIterative(input, name);
  if (omega.success) return base;

  const message =
    omega.error.issues[0]?.message ?? 'ω debe ser mayor que 0 y menor que 2.';
  return {
    ok: false,
    errors: [...base.errors, message] as [string, ...string[]],
    warnings: base.warnings,
  };
}
