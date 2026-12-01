import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatCompact } from '@/core/format';
import {
  iterativeParamsSchema,
  maxIterSchema,
  omegaSchema,
  PARAM_DEFAULTS,
  parseDecimal,
  relaxationParamsSchema,
  TOL_DECIMALS,
  tolDecimalsSchema,
  toleranceFromDecimals,
  tolSchema,
  validateParam,
} from '@/core/validators/params';

describe('defaults', () => {
  it('are tol = 1e-6, maxIter = 100 and ω = 1.25', () => {
    expect(PARAM_DEFAULTS).toEqual({ tol: 1e-6, maxIter: 100, omega: 1.25 });
  });

  it('pass their own schemas', () => {
    expect(relaxationParamsSchema.parse(PARAM_DEFAULTS)).toEqual(
      PARAM_DEFAULTS,
    );
    expect(iterativeParamsSchema.safeParse(PARAM_DEFAULTS).success).toBe(true);
  });
});

describe('tolSchema', () => {
  it('accepts the limits 1e-15 and 0.1', () => {
    expect(tolSchema.safeParse(1e-15).success).toBe(true);
    expect(tolSchema.safeParse(0.1).success).toBe(true);
  });

  it('explains why a value is rejected', () => {
    expect(validateParam(tolSchema, '0')).toEqual({
      ok: false,
      error: 'La tolerancia debe ser mayor que 0.',
    });
    expect(validateParam(tolSchema, '1e-16')).toMatchObject({
      ok: false,
      error: expect.stringContaining('al menos 1e-15'),
    });
    expect(validateParam(tolSchema, '0.5')).toEqual({
      ok: false,
      error: 'La tolerancia debe ser como máximo 0.1.',
    });
  });
});

describe('maxIterSchema', () => {
  it('accepts integers from 1 to 1000', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1000 }), (n) => {
        expect(maxIterSchema.safeParse(n).success).toBe(true);
      }),
    );
  });

  it('rejects non-integers and values out of range', () => {
    expect(validateParam(maxIterSchema, '10.5')).toEqual({
      ok: false,
      error: 'Las iteraciones máximas deben ser un número entero.',
    });
    expect(validateParam(maxIterSchema, '0')).toEqual({
      ok: false,
      error: 'Las iteraciones máximas deben ser al menos 1.',
    });
    expect(validateParam(maxIterSchema, '1001')).toEqual({
      ok: false,
      error: 'Las iteraciones máximas deben ser como máximo 1000.',
    });
  });

  it('rejects every non-integer', () => {
    fc.assert(
      fc.property(
        fc
          .double({ min: 1, max: 1000, noNaN: true })
          .filter((x) => !Number.isInteger(x)),
        (x) => {
          expect(maxIterSchema.safeParse(x).success).toBe(false);
        },
      ),
    );
  });
});

describe('omegaSchema', () => {
  it('accepts every ω strictly between 0 and 2', () => {
    fc.assert(
      fc.property(
        fc.double({
          min: 0,
          max: 2,
          noNaN: true,
          minExcluded: true,
          maxExcluded: true,
        }),
        (omega) => {
          expect(omegaSchema.safeParse(omega).success).toBe(true);
        },
      ),
    );
  });

  it('rejects 0 and 2', () => {
    expect(validateParam(omegaSchema, '0')).toEqual({
      ok: false,
      error: 'ω debe ser mayor que 0.',
    });
    expect(validateParam(omegaSchema, '2')).toEqual({
      ok: false,
      error: 'ω debe ser menor que 2.',
    });
  });
});

describe('parseDecimal', () => {
  it('reads decimals with point or comma and scientific notation', () => {
    expect(parseDecimal('0.5')).toBe(0.5);
    expect(parseDecimal(' 0,5 ')).toBe(0.5);
    expect(parseDecimal('1e-6')).toBe(1e-6);
    expect(parseDecimal('-2.5E3')).toBe(-2500);
    expect(parseDecimal('.25')).toBe(0.25);
  });

  it('rejects text that is not a plain number', () => {
    for (const raw of [
      '',
      'abc',
      '1/2',
      '0x10',
      '1,000.5',
      'Infinity',
      '1e400',
    ]) {
      expect(parseDecimal(raw)).toBeNull();
    }
  });

  it('reads back any finite number written by toString', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (x) => {
        expect(parseDecimal(String(x))).toBe(x === 0 ? 0 : x);
      }),
    );
  });
});

describe('validateParam', () => {
  it('returns the value when it is valid', () => {
    expect(validateParam(omegaSchema, '1,5')).toEqual({ ok: true, value: 1.5 });
  });

  it('asks for a value when the field is empty', () => {
    expect(validateParam(tolSchema, '  ')).toEqual({
      ok: false,
      error: 'Escribe un valor.',
    });
  });

  it('explains how to write a number', () => {
    expect(validateParam(tolSchema, 'abc')).toEqual({
      ok: false,
      error:
        '«abc» no es un número. Usa punto o coma decimal, por ejemplo 0.5 o 1e-6.',
    });
  });
});

describe('formatCompact', () => {
  it('uses 3 significant digits and scientific notation for tiny or huge values', () => {
    expect(formatCompact(1e-6)).toBe('1e-6');
    expect(formatCompact(0.5)).toBe('0.5');
    expect(formatCompact(3.2149e-10)).toBe('3.21e-10');
    expect(formatCompact(1234.5)).toBe('1230');
    expect(formatCompact(2.5e7)).toBe('2.5e+7');
    expect(formatCompact(0)).toBe('0');
  });

  it('names values that are not finite', () => {
    expect(formatCompact(Number.NaN)).toBe('NaN');
    expect(formatCompact(Number.POSITIVE_INFINITY)).toBe('∞');
    expect(formatCompact(Number.NEGATIVE_INFINITY)).toBe('-∞');
  });
});

describe('tolerance as n decimals (HU-05)', () => {
  it('is 0.5·10⁻ⁿ, as in class: 4 decimals → 0.00005', () => {
    expect(toleranceFromDecimals(4)).toBe(0.00005);
    expect(toleranceFromDecimals(1)).toBe(0.05);
    expect(toleranceFromDecimals(7)).toBe(5e-8);
  });

  it('stays inside the tolerance limits for every allowed n', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: TOL_DECIMALS.min, max: TOL_DECIMALS.max }),
        (n) => {
          expect(tolDecimalsSchema.safeParse(n).success).toBe(true);
          expect(tolSchema.safeParse(toleranceFromDecimals(n)).success).toBe(
            true,
          );
        },
      ),
    );
  });

  it('rejects decimals out of range', () => {
    expect(validateParam(tolDecimalsSchema, '0')).toEqual({
      ok: false,
      error: 'Los decimales deben ser al menos 1.',
    });
    expect(validateParam(tolDecimalsSchema, '2.5')).toEqual({
      ok: false,
      error: 'Los decimales deben ser un número entero.',
    });
  });
});
