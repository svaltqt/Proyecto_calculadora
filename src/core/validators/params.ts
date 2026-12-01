import { z } from 'zod';
import { parseDecimal } from '@/core/parsers/number';

export { parseDecimal };

export const PARAM_DEFAULTS = {
  tol: 1e-6,
  maxIter: 100,
  omega: 1.25,
} as const;

export const tolSchema = z
  .number({ error: 'La tolerancia debe ser un número.' })
  .gt(0, 'La tolerancia debe ser mayor que 0.')
  .min(
    1e-15,
    'La tolerancia debe ser al menos 1e-15: un valor menor está por debajo de la precisión de la máquina.',
  )
  .max(0.1, 'La tolerancia debe ser como máximo 0.1.');

export const maxIterSchema = z
  .number({ error: 'Las iteraciones máximas deben ser un número.' })
  .int('Las iteraciones máximas deben ser un número entero.')
  .min(1, 'Las iteraciones máximas deben ser al menos 1.')
  .max(1000, 'Las iteraciones máximas deben ser como máximo 1000.');

export const omegaSchema = z
  .number({ error: 'ω debe ser un número.' })
  .gt(0, 'ω debe ser mayor que 0.')
  .lt(2, 'ω debe ser menor que 2.');

/** Limits of "n decimales": tol = 0.5·10⁻ⁿ must stay inside tolSchema. */
export const TOL_DECIMALS = { min: 1, max: 14, default: 6 } as const;

export const tolDecimalsSchema = z
  .number({ error: 'Los decimales deben ser un número.' })
  .int('Los decimales deben ser un número entero.')
  .min(
    TOL_DECIMALS.min,
    `Los decimales deben ser al menos ${TOL_DECIMALS.min}.`,
  )
  .max(
    TOL_DECIMALS.max,
    `Los decimales deben ser como máximo ${TOL_DECIMALS.max}.`,
  );

/**
 * Tolerance for "n decimales", as in class: tol = 0.5·10⁻ⁿ, so 4 decimals
 * give 0.00005. Built from the literal 5e-(n+1) to avoid 0.5 * 10 ** -n noise.
 */
export function toleranceFromDecimals(decimals: number): number {
  return Number(`5e-${decimals + 1}`);
}

/** Jacobi and Gauss-Seidel. */
export const iterativeParamsSchema = z.object({
  tol: tolSchema,
  maxIter: maxIterSchema,
});

/** SOR adds the relaxation factor. */
export const relaxationParamsSchema = iterativeParamsSchema.extend({
  omega: omegaSchema,
});

export type IterativeParams = z.infer<typeof iterativeParamsSchema>;
export type RelaxationParams = z.infer<typeof relaxationParamsSchema>;

export type ParamCheck =
  | { ok: true; value: number }
  | { ok: false; error: string };

/** Parses the raw text and checks it against a schema. Errors are in Spanish. */
export function validateParam(
  schema: z.ZodType<number>,
  raw: string,
): ParamCheck {
  const text = raw.trim();
  if (text === '') return { ok: false, error: 'Escribe un valor.' };
  const value = parseDecimal(text);
  if (value === null) {
    return {
      ok: false,
      error: `«${text}» no es un número. Usa punto o coma decimal, por ejemplo 0.5 o 1e-6.`,
    };
  }
  const result = schema.safeParse(value);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    error: result.error.issues[0]?.message ?? 'El valor no es válido.',
  };
}
