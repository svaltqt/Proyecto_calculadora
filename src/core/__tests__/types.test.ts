import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
  IterationRow,
  MethodResult,
  ValidationResult,
  Vector,
  VerificationResult,
} from '@/core/types';

describe('core types', () => {
  it('builds a MethodResult with iteration rows as steps', () => {
    const steps: IterationRow<'x1' | 'x2'>[] = [
      { k: 0, values: { x1: 0, x2: 0 }, error: null },
      { k: 1, values: { x1: 1, x2: 2 }, error: 2 },
    ];
    const result: MethodResult<Vector, IterationRow<'x1' | 'x2'>> = {
      solution: [1, 2],
      steps,
      warnings: [],
      converged: true,
      iterations: 1,
    };

    expect(result.steps).toHaveLength(2);
    expectTypeOf(result.solution).toEqualTypeOf<Vector>();
    expectTypeOf(result.steps[0].values).toEqualTypeOf<
      Record<'x1' | 'x2', number>
    >();
  });

  it('requires at least one error when validation fails', () => {
    const failed: ValidationResult = {
      ok: false,
      errors: ['La matriz debe ser cuadrada'],
      warnings: [],
    };
    const passed: ValidationResult = { ok: true, errors: [], warnings: [] };

    expect(failed.ok).toBe(false);
    expect(passed.errors).toHaveLength(0);
    // @ts-expect-error a failed validation needs at least one error
    const invalid: ValidationResult = { ok: false, errors: [], warnings: [] };
    expect(invalid.errors).toHaveLength(0);
  });

  it('builds a VerificationResult', () => {
    const verification: VerificationResult = {
      ok: true,
      residual: 1e-9,
      tolerance: 1e-6,
    };

    expect(verification.residual).toBeLessThan(verification.tolerance);
  });
});
