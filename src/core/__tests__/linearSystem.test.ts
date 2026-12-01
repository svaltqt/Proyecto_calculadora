import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  parseEquation,
  parseLinearSystem,
  splitTerms,
  systemToEquations,
} from '@/core/parsers/linearSystem';
import { variableNames } from '@/core/variables';

const xyz = ['x', 'y', 'z'];

const row = (text: string, names = xyz) => {
  const result = parseEquation(text, names);
  if (!result.ok) throw new Error(result.message);
  return [...result.coefficients, result.rhs];
};

const error = (text: string, names = xyz) => {
  const result = parseEquation(text, names);
  return result.ok ? null : result.message;
};

describe('splitTerms', () => {
  it('splits on top-level signs and keeps them', () => {
    expect(splitTerms('2x - 3y + 1')).toEqual(['2x', '- 3y', '+ 1']);
    expect(splitTerms('-x+y')).toEqual(['-x', '+y']);
  });

  it('does not split inside parentheses, after * or in 1e-3', () => {
    expect(splitTerms('2(x - y) + 1e-3z')).toEqual(['2(x - y)', '+ 1e-3z']);
    expect(splitTerms('2*-x - 1')).toEqual(['2*-x', '- 1']);
  });
});

describe('parseEquation', () => {
  it('reads the example of the user story', () => {
    expect(row('2x + 3y - z = 5')).toEqual([2, 3, -1, 5]);
  });

  it('accepts implicit coefficients', () => {
    expect(row('x - y + z = 0')).toEqual([1, -1, 1, 0]);
    expect(row('-y = 4')).toEqual([0, -1, 0, 4]);
  });

  it('accepts fractions and decimals', () => {
    expect(row('1/2 x + 0.25y = 3/4')).toEqual([0.5, 0.25, 0, 0.75]);
    expect(row('x/4 - 1/2y = 1')).toEqual([0.25, -0.5, 0, 1]);
  });

  it('moves variables and constants across the "="', () => {
    expect(row('2x + 1 = y - 3')).toEqual([2, -1, 0, -4]);
    expect(row('5 = x')).toEqual([-1, 0, 0, -5]);
  });

  it('adds repeated variables and expands parentheses', () => {
    expect(row('x + x + 2(y - z) = 1')).toEqual([2, 2, -2, 1]);
  });

  it('accepts a term whose derivative only looks variable, like x*0', () => {
    expect(row('x*0 + y = 1')).toEqual([0, 1, 0, 1]);
  });

  it('accepts constants such as sqrt(2) and pi', () => {
    const [a, b] = row('sqrt(2)x + pi y = 1');
    expect(a).toBeCloseTo(Math.SQRT2, 15);
    expect(b).toBeCloseTo(Math.PI, 15);
  });

  it('uses x1 … xn for n > 3', () => {
    expect(row('x1 - 2x4 = 3', variableNames(4))).toEqual([1, 0, 0, -2, 3]);
  });

  it('rejects non-linear terms naming the term', () => {
    expect(error('xy + z = 1')).toBe('El término «xy» no es lineal.');
    expect(error('2x^2 - y = 0')).toBe('El término «2x^2» no es lineal.');
    expect(error('x + sin(x) = 0')).toBe('El término «+ sin(x)» no es lineal.');
    expect(error('1/x = 2')).toBe('El término «1/x» no es lineal.');
    expect(error('x1x2 = 1', variableNames(4))).toBe(
      'El término «x1x2» no es lineal.',
    );
  });

  it('rejects variables that are not allowed', () => {
    expect(error('x + w = 1')).toBe(
      'La variable «w» no está permitida: usa x, y o z.',
    );
    expect(error('x1 = 1')).toBe(
      'La variable «x1» no está permitida: usa x, y o z.',
    );
    expect(error('x + y = 1', variableNames(4))).toBe(
      'La variable «x» no está permitida: usa x1 a x4.',
    );
  });

  it('explains a missing or repeated "="', () => {
    expect(error('2x + y')).toBe('Falta el signo «=».');
    expect(error('x = y = 1')).toBe('Hay más de un signo «=».');
    expect(error(' = 3')).toBe('Falta el lado izquierdo del «=».');
    expect(error('x = ')).toBe('Falta el lado derecho del «=».');
  });

  it('explains a term it cannot read', () => {
    expect(error('2x + * y = 1')).toBe('No se entiende «+ * y».');
    expect(error('x/0 = 1')).toBe(
      'El término «x/0» no da un coeficiente numérico finito.',
    );
  });
});

describe('parseLinearSystem', () => {
  it('reads one equation per line and ignores blank lines', () => {
    expect(
      parseLinearSystem('4x - y + z = 7\n\nx + 3y = 2\n-x + 2z = 1\n', 3),
    ).toEqual({
      ok: true,
      system: {
        A: [
          [4, -1, 1],
          [1, 3, 0],
          [-1, 0, 2],
        ],
        b: [7, 2, 1],
      },
    });
  });

  it('reports each bad line with its number and a wrong count', () => {
    expect(parseLinearSystem('x + y = 1\nxy = 2\n\nx + w = 0', 2)).toEqual({
      ok: false,
      errors: [
        { line: 2, message: 'El término «xy» no es lineal.' },
        {
          line: 4,
          message: 'La variable «w» no está permitida: usa x o y.',
        },
        { message: 'Hay 3 ecuaciones; un sistema de 2×2 necesita 2.' },
      ],
    });
  });
});

describe('systemToEquations', () => {
  it('writes the system as the user would', () => {
    expect(
      systemToEquations({
        A: [
          [4, -1, 1],
          [0, 0.5, -2],
          [0, 0, 0],
        ],
        b: [7, -3, 0],
      }),
    ).toBe('4x - y + z = 7\n0.5y - 2z = -3\n0 = 0');
  });

  it('round-trips: matrix → text → parser returns the same matrix', () => {
    const value = fc
      .oneof(
        fc.integer({ min: -20, max: 20 }),
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),
      )
      .map((x) => (Object.is(x, -0) ? 0 : x));
    const system = fc.integer({ min: 2, max: 6 }).chain((n) =>
      fc.record({
        A: fc.array(fc.array(value, { minLength: n, maxLength: n }), {
          minLength: n,
          maxLength: n,
        }),
        b: fc.array(value, { minLength: n, maxLength: n }),
      }),
    );
    fc.assert(
      fc.property(system, (s) => {
        expect(parseLinearSystem(systemToEquations(s), s.A.length)).toEqual({
          ok: true,
          system: s,
        });
      }),
    );
  });
});
