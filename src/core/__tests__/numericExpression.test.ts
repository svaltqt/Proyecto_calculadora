import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  parseNumericExpression,
  readInitialVector,
  resizeInitialVector,
  zeroInitialVector,
} from '@/core/parsers/numericExpression';

const numberFrom = (text: string) => {
  const result = parseNumericExpression(text);
  return result.ok ? result.value : null;
};
const errorOf = (text: string) => {
  const result = parseNumericExpression(text);
  return result.ok ? null : result.error;
};

describe('parseNumericExpression', () => {
  it('reads plain numbers with point or comma', () => {
    expect(numberFrom('0')).toBe(0);
    expect(numberFrom('1,5')).toBe(1.5);
    expect(numberFrom('-2e-3')).toBe(-0.002);
  });

  it('reads the expressions of the course: N-5 starts at (π/9, π/6)', () => {
    expect(numberFrom('pi/9')).toBeCloseTo(Math.PI / 9, 15);
    expect(numberFrom('π/6')).toBeCloseTo(Math.PI / 6, 15);
    expect(numberFrom('sqrt(2)')).toBeCloseTo(Math.SQRT2, 15);
    expect(numberFrom('2sen(pi/6)')).toBeCloseTo(1, 15);
    expect(numberFrom('ln(e)')).toBeCloseTo(1, 15);
    expect(numberFrom('log(100)')).toBeCloseTo(2, 15);
    expect(numberFrom('2**3')).toBe(8);
  });

  it('shows what it understood', () => {
    const result = parseNumericExpression('sqrt(2)');
    expect(result.ok && result.tex).toContain('sqrt');
  });

  it('rejects variables, empty text and values that are not real', () => {
    expect(errorOf('')).toBe('Escribe un valor.');
    expect(errorOf('x + 1')).toContain('«x» no es un número');
    expect(errorOf('a')).toContain('«a»');
    expect(errorOf('sqrt(-1)')).toContain('no da un número real');
    expect(errorOf('1/0')).toContain('no da un número real');
    expect(errorOf('x = 1')).toContain('sin «=»');
    expect(errorOf('(1 + 2')).toContain('No se entiende');
  });

  it('reads back any finite number', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (x) => {
        expect(numberFrom(String(x))).toBe(x === 0 ? 0 : x);
      }),
    );
  });
});

describe('initial vector', () => {
  it('is 0 by default and keeps values when n changes', () => {
    expect(zeroInitialVector(3)).toEqual(['0', '0', '0']);
    expect(resizeInitialVector(['1', 'pi'], 3)).toEqual(['1', 'pi', '0']);
    expect(resizeInitialVector(['1', 'pi', '2'], 2)).toEqual(['1', 'pi']);
  });

  it('gives the values only when every component is valid', () => {
    expect(readInitialVector(['1', 'pi/2']).values).toEqual([1, Math.PI / 2]);
    const bad = readInitialVector(['1', 'y']);
    expect(bad.values).toBeNull();
    expect(bad.checks[1].ok).toBe(false);
  });
});
