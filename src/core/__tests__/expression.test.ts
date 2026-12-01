import fc from 'fast-check';
import { abs, evaluate, type MathType, subtract } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { parseExpression, prepareExpression } from '@/core/parsers/expression';

const prepared = (text: string) => prepareExpression(text).text;

const errorOf = (text: string) => {
  const result = parseExpression(text);
  return result.ok ? null : result.errors[0];
};

describe('prepareExpression', () => {
  it('turns ** into ^ and π into pi', () => {
    expect(prepared('x**2 + y**2')).toBe('x^2 + y^2');
    expect(prepared('2πx')).toBe('2 pi x');
  });

  it('turns ln( into log( and keeps log10(', () => {
    expect(prepared('ln(x) + log10(y)')).toBe('log(x) + log10(y)');
  });

  it('splits runs of x and y into products', () => {
    expect(prepared('xy')).toBe('x y');
    expect(prepared('xxy')).toBe('x x y');
    expect(prepared('3xy')).toBe('3 x y');
  });

  it('does not break function names', () => {
    expect(prepared('exp(x) + sqrt(y)')).toBe('exp(x) + sqrt(y)');
  });

  it('multiplies a variable or constant written before a parenthesis', () => {
    expect(prepared('x(y+1)')).toBe('x*(y+1)');
    expect(prepared('xy(x+1)')).toBe('x y*(x+1)');
    expect(prepared('pi(x)')).toBe('pi*(x)');
  });

  it('accepts a decimal comma', () => {
    expect(prepared('0,5x')).toBe('0.5 x');
  });

  it('separates a name from the number before it, so 2e is 2·e', () => {
    expect(prepared('2e')).toBe('2 e');
    const result = parseExpression('2e');
    expect(result.ok && result.node.evaluate()).toBeCloseTo(2 * Math.E, 12);
  });
});

describe('parseExpression', () => {
  it('accepts implicit multiplication', () => {
    for (const [typed, explicit] of [
      ['2x', '2*x'],
      ['3xy', '3*x*y'],
      ['x(y+1)', 'x*(y+1)'],
      ['2(x - y)', '2*(x - y)'],
    ]) {
      const result = parseExpression(typed);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.node.evaluate({ x: 1.5, y: -2 })).toBeCloseTo(
          evaluate(explicit, { x: 1.5, y: -2 }),
          12,
        );
      }
    }
  });

  it('reads ln as the natural log and log10 as base 10', () => {
    const result = parseExpression('ln(x) + log10(y)');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.node.evaluate({ x: Math.E, y: 1000 })).toBeCloseTo(4, 12);
      expect(result.tex).toContain('\\ln');
      expect(result.tex).toContain('\\log_{10}');
    }
  });

  it('builds the LaTeX for the preview', () => {
    const result = parseExpression('x**2 + y**2 - 4');
    expect(result.ok && result.tex).toBe('{ x}^{2}+{ y}^{2}-4');
    const root = parseExpression('sqrt(x)');
    expect(root.ok && root.tex).toBe('\\sqrt{ x}');
  });

  it('names a variable that is not allowed and where it is', () => {
    expect(errorOf('x + z')).toEqual({
      message:
        'La variable «z» no está permitida en la posición 5: usa solo x, y.',
      position: 4,
    });
    expect(errorOf('x1 + y')?.message).toContain('«x1»');
  });

  it('names a function that is not available', () => {
    expect(errorOf('foo(x)')).toEqual({
      message:
        'La función «foo» no está disponible en la posición 1: usa sin, cos, tan, exp, ln, log, sqrt o abs.',
      position: 0,
    });
  });

  it('asks for parentheses after a function', () => {
    expect(errorOf('sin x')).toEqual({
      message: '«sin» necesita paréntesis en la posición 1: escribe sin(…).',
      position: 0,
    });
  });

  it('points at the parenthesis that is never closed', () => {
    expect(errorOf('x + sqrt(y - 1')).toEqual({
      message: 'Falta cerrar el paréntesis que se abre en la posición 9.',
      position: 8,
    });
  });

  it('points at an extra closing parenthesis', () => {
    expect(errorOf('x + 1)')).toEqual({
      message: 'Sobra un paréntesis de cierre en la posición 6.',
      position: 5,
    });
  });

  it('keeps positions on the typed text after rewriting it', () => {
    // "**" and "xy" change the length; the error still points at "z".
    expect(errorOf('x**2 + xy + z')?.position).toBe(12);
    expect(errorOf('ln(x) + (y')?.position).toBe(8);
  });

  it('explains other syntax errors in Spanish', () => {
    expect(errorOf('x + ')?.message).toBe(
      'La expresión está incompleta: falta algo en la posición 5.',
    );
    expect(errorOf('x + * y')?.message).toBe(
      'Falta un número o una variable en la posición 5.',
    );
    expect(errorOf('x $ y')?.message).toBe(
      'El carácter «$» no está permitido en la posición 3.',
    );
    expect(errorOf('x^2 = 1')?.message).toContain('Quita el «=»');
    expect(errorOf('   ')).toEqual({ message: 'Escribe una expresión.' });
  });
});

/** [typed by a student, the same expression written by hand for mathjs] */
type Pair = [string, string];

const { expr } = fc.letrec<{
  expr: Pair;
  leaf: Pair;
  product: Pair;
  power: Pair;
  call: Pair;
  sum: Pair;
  times: Pair;
}>((tie) => ({
  expr: fc.oneof(
    { maxDepth: 4, depthSize: 'small' },
    tie('leaf'),
    tie('product'),
    tie('power'),
    tie('call'),
    tie('sum'),
    tie('times'),
  ),
  leaf: fc.constantFrom<Pair>(
    ['x', 'x'],
    ['y', 'y'],
    ['2', '2'],
    ['3.5', '3.5'],
    ['0,5', '0.5'],
    ['pi', 'pi'],
    ['π', 'pi'],
    ['e', 'e'],
  ),
  product: fc
    .tuple(
      fc.integer({ min: 2, max: 9 }),
      fc.constantFrom<Pair>(
        ['x', 'x'],
        ['xy', 'x*y'],
        ['xxy', 'x*x*y'],
        ['yx', 'y*x'],
      ),
    )
    .map(([c, [typed, hand]]): Pair => [`${c}${typed}`, `${c}*${hand}`]),
  power: fc
    .tuple(tie('leaf'), fc.integer({ min: 2, max: 3 }))
    .map(([[typed, hand], k]): Pair => [`(${typed})**${k}`, `(${hand})^${k}`]),
  call: fc
    .tuple(
      fc.constantFrom<Pair>(
        ['ln', 'log'],
        ['log10', 'log10'],
        ['sqrt', 'sqrt'],
        ['sin', 'sin'],
        ['cos', 'cos'],
        ['tan', 'tan'],
        ['exp', 'exp'],
        ['abs', 'abs'],
      ),
      tie('expr'),
    )
    .map(
      ([[f, g], [typed, hand]]): Pair => [`${f}(${typed})`, `${g}(${hand})`],
    ),
  sum: fc
    .tuple(tie('expr'), fc.constantFrom('+', '-'), tie('expr'))
    .map(
      ([[a, ah], op, [b, bh]]): Pair => [
        `${a} ${op} ${b}`,
        `${ah} ${op} ${bh}`,
      ],
    ),
  times: fc
    .tuple(
      fc.constantFrom<Pair>(['x', 'x'], ['y', 'y'], ['2', '2'], ['xy', 'x*y']),
      tie('expr'),
    )
    .map(
      ([[f, fh], [typed, hand]]): Pair => [`${f}(${typed})`, `${fh}*(${hand})`],
    ),
}));

function sameValue(a: MathType, b: MathType): boolean {
  const difference = abs(subtract(a, b) as never) as unknown as number;
  if (!Number.isFinite(difference)) return String(a) === String(b);
  const scale = abs(a as never) as unknown as number;
  return difference <= 1e-9 * (1 + (Number.isFinite(scale) ? scale : 0));
}

describe('property', () => {
  it('evaluates like the same expression written by hand', () => {
    const point = fc.double({ min: -3, max: 3, noNaN: true });
    fc.assert(
      fc.property(expr, point, point, ([typed, hand], x, y) => {
        const result = parseExpression(typed);
        if (!result.ok)
          throw new Error(`${typed}: ${result.errors[0].message}`);
        const scope = { x, y };
        expect(
          sameValue(result.node.evaluate(scope), evaluate(hand, scope)),
        ).toBe(true);
      }),
    );
  });
});
