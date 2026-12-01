import {
  isConstantNode,
  isFunctionNode,
  isSymbolNode,
  type MathNode,
  OperatorNode,
  ParenthesisNode,
  parse,
} from 'mathjs';

/** Variables of a 2×2 nonlinear system. x1 and x2 are accepted as aliases. */
export const EXPRESSION_VARIABLES = ['x', 'y'] as const;
export const EXPRESSION_CONSTANTS = ['pi', 'e'] as const;
/** Functions as mathjs names: `log` is the natural log, `log10` base 10. */
export const EXPRESSION_FUNCTIONS = [
  'sqrt',
  'sin',
  'cos',
  'tan',
  'exp',
  'log',
  'log10',
  'abs',
] as const;

/**
 * Names typed with the course notation and their mathjs name. Applied once
 * per name, so "ln" → "log" is never turned again into "log10".
 */
const ALIASES: Record<string, string> = {
  ln: 'log',
  log: 'log10',
  sen: 'sin',
};
const VARIABLE_ALIASES: Record<string, string> = { x1: 'x', x2: 'y' };

const CONSTANTS = new Set<string>(EXPRESSION_CONSTANTS);
const MATHJS_FUNCTIONS = new Set<string>(EXPRESSION_FUNCTIONS);
const MATHJS_SYMBOLS = new Set<string>([
  ...EXPRESSION_VARIABLES,
  ...EXPRESSION_CONSTANTS,
]);
/** Function names a student may type. */
const TYPED_FUNCTIONS = new Set<string>([
  ...EXPRESSION_FUNCTIONS.filter((name) => name !== 'log'),
  ...Object.keys(ALIASES),
]);
/** A run of variables: x, y, xy, 3xy's "xy", x1x2… */
const VARIABLE_RUN = /^(?:x[12]|x|y)+$/;

export interface ExpressionError {
  message: string;
  /** 0-based index in the text as typed; the message shows it 1-based. */
  position?: number;
}

export type ExpressionResult =
  | {
      ok: true;
      /** f(x, y), with f = lhs − (rhs) when the text is an equation. */
      node: MathNode;
      /** LaTeX of f(x, y), without "= 0". */
      tex: string;
      /** LaTeX of the equation as typed ("lhs = rhs"), or null without "=". */
      equationTex: string | null;
      errors: [];
    }
  | {
      ok: false;
      node: null;
      tex: null;
      equationTex: null;
      errors: [ExpressionError];
    };

export interface PreparedExpression {
  /** Text for mathjs. */
  text: string;
  /** map[k] is the index in the typed text of the character k of `text`. */
  map: number[];
}

interface Identifier {
  name: string;
  start: number;
  /** Followed by "(" (ignoring spaces). */
  call: boolean;
}

interface Scan extends PreparedExpression {
  identifiers: Identifier[];
  badChar: { char: string; index: number } | null;
}

const NUMBER = /^(?:\d+(?:[.,]\d+)?|\.\d+)(?:[eE][+-]?\d+)?/;
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*/;
const ALLOWED_CHAR = /[\s+\-*/^().]/;

function nextNonSpace(text: string, from: number): string | undefined {
  let i = from;
  while (i < text.length && /\s/.test(text[i])) i++;
  return text[i];
}

/**
 * Rewrites what a student types into mathjs syntax, keeping track of where
 * each character came from so errors can point at the typed text. Only
 * source[from, to) is read; indices stay those of the whole text.
 * - "**" → "^", "π" → "pi", a decimal comma 0,5 → 0.5
 * - "ln(" → "log(" (natural log in mathjs), "log(" → "log10(", "sen(" → "sin("
 * - runs of variables are products: "xy" → "x y", "3xy" → "3 x y";
 *   x1 and x2 become x and y
 * - a variable or constant before "(" multiplies it: "x(y+1)" → "x*(y+1)"
 */
function scan(source: string, from = 0, to = source.length): Scan {
  let text = '';
  const map: number[] = [];
  const identifiers: Identifier[] = [];
  let badChar: Scan['badChar'] = null;
  const emit = (chars: string, origin: number) => {
    text += chars;
    for (let k = 0; k < chars.length; k++) map.push(origin);
  };

  let i = from;
  while (i < to) {
    const rest = source.slice(i, to);
    if (rest.startsWith('**')) {
      emit('^', i);
      i += 2;
      continue;
    }
    const number = rest.match(NUMBER);
    if (number) {
      emit(number[0].replace(',', '.'), i);
      i += number[0].length;
      continue;
    }
    const word = source[i] === 'π' ? 'pi' : rest.match(IDENTIFIER)?.[0];
    if (word) {
      const length = source[i] === 'π' ? 1 : word.length;
      const call = nextNonSpace(source.slice(0, to), i + length) === '(';
      identifiers.push({ name: word, start: i, call });
      // Keep it apart from a previous name: "πx" must not become "pix".
      if (/[A-Za-z0-9_]$/.test(text)) emit(' ', i);
      const isRun = VARIABLE_RUN.test(word);
      if (isRun) {
        let k = 0;
        for (const piece of word.match(/x[12]|x|y/g) ?? []) {
          emit(
            `${k === 0 ? '' : ' '}${VARIABLE_ALIASES[piece] ?? piece}`,
            i + k,
          );
          k += piece.length;
        }
      } else {
        emit(ALIASES[word] ?? word, i);
      }
      if ((isRun || CONSTANTS.has(word)) && call) emit('*', i + length);
      i += length;
      continue;
    }
    if (!ALLOWED_CHAR.test(source[i]))
      badChar ??= { char: source[i], index: i };
    emit(source[i], i);
    i++;
  }
  map.push(to);
  return { text, map, identifiers, badChar };
}

export function prepareExpression(source: string): PreparedExpression {
  const { text, map } = scan(source);
  return { text, map };
}

const at = (index: number) => `en la posición ${index + 1}`;

type Failure = Extract<ExpressionResult, { ok: false }>;

function fail(message: string, position?: number): Failure {
  return {
    ok: false,
    node: null,
    tex: null,
    equationTex: null,
    errors: [{ message, position }],
  };
}

/** Index of the "(" in source[from, to) that is never closed, if any. */
function unclosedParenthesis(
  source: string,
  from: number,
  to: number,
): number | null {
  const open: number[] = [];
  for (let i = from; i < to; i++) {
    if (source[i] === '(') open.push(i);
    else if (source[i] === ')') open.pop();
  }
  return open.at(-1) ?? null;
}

/** Spanish version of a mathjs syntax error, pointing at the typed text. */
function translate(
  error: unknown,
  source: string,
  map: number[],
  from: number,
  to: number,
): Failure {
  const raw = error instanceof Error ? error.message : String(error);
  const char = (error as { char?: number }).char;
  const index =
    typeof char === 'number'
      ? map[Math.min(Math.max(char - 1, 0), map.length - 1)]
      : undefined;
  const where = index === undefined ? '' : ` ${at(index)}`;

  if (/Parenthesis \) expected/.test(raw)) {
    const open = unclosedParenthesis(source, from, to);
    return open === null
      ? fail(`Falta cerrar un paréntesis${where}.`, index)
      : fail(`Falta cerrar el paréntesis que se abre ${at(open)}.`, open);
  }
  if (/Unexpected operator \)/.test(raw)) {
    return fail(`Sobra un paréntesis de cierre${where}.`, index);
  }
  const operator = raw.match(/Unexpected operator (\S+)/);
  if (operator) {
    return fail(
      `El operador «${operator[1]}» está fuera de lugar${where}.`,
      index,
    );
  }
  if (/Unexpected end of expression/.test(raw)) {
    return fail(`La expresión está incompleta: falta algo${where}.`, index);
  }
  if (/Value expected/.test(raw)) {
    return fail(`Falta un número o una variable${where}.`, index);
  }
  const part = raw.match(/Unexpected part "(.+?)"/);
  if (part) return fail(`No se entiende «${part[1]}»${where}.`, index);
  return fail(`No se entiende la expresión${where}.`, index);
}

/** Parses source[from, to): one side of an equation, or the whole text. */
function parseSide(
  source: string,
  from: number,
  to: number,
): { ok: true; node: MathNode } | Failure {
  const { text, map, identifiers, badChar } = scan(source, from, to);
  if (badChar) {
    return fail(
      `El carácter «${badChar.char}» no está permitido ${at(badChar.index)}.`,
      badChar.index,
    );
  }

  for (const { name, start, call } of identifiers) {
    if (TYPED_FUNCTIONS.has(name)) {
      if (!call) {
        return fail(
          `«${name}» necesita paréntesis ${at(start)}: escribe ${name}(…).`,
          start,
        );
      }
      continue;
    }
    if (CONSTANTS.has(name) || VARIABLE_RUN.test(name)) continue;
    return call
      ? fail(
          `La función «${name}» no está disponible ${at(start)}: usa sin, cos, tan, exp, ln, log, sqrt o abs.`,
          start,
        )
      : fail(
          `La variable «${name}» no está permitida ${at(start)}: usa solo x, y.`,
          start,
        );
  }

  let node: MathNode;
  try {
    node = parse(text);
  } catch (error) {
    return translate(error, source, map, from, to);
  }

  // Defense in depth: every symbol and function in the tree must be allowed.
  const stray = node.filter((child) => {
    if (isFunctionNode(child)) return !MATHJS_FUNCTIONS.has(child.fn.name);
    if (isSymbolNode(child)) {
      return (
        !MATHJS_SYMBOLS.has(child.name) && !MATHJS_FUNCTIONS.has(child.name)
      );
    }
    return false;
  });
  if (stray.length > 0) return fail('No se entiende la expresión.');
  return { ok: true, node };
}

/**
 * Parses f(x, y) as typed in the assisted editor. Only x, y (or x1, x2),
 * pi, e and the palette functions are allowed. One "=" is accepted:
 * "lhs = rhs" becomes f = lhs − (rhs). Errors are in Spanish with a position.
 */
export function parseExpression(source: string): ExpressionResult {
  if (source.trim() === '') return fail('Escribe una expresión.');

  const equals = [...source.matchAll(/=/g)].map((match) => match.index);
  if (equals.length > 1) {
    return fail(
      `Hay más de un «=»: la ecuación solo puede tener uno. Sobra el que está ${at(equals[1])}.`,
      equals[1],
    );
  }

  if (equals.length === 0) {
    const whole = parseSide(source, 0, source.length);
    if (!whole.ok) return whole;
    return {
      ok: true,
      node: whole.node,
      tex: whole.node.toTex(),
      equationTex: null,
      errors: [],
    };
  }

  const sign = equals[0];
  if (source.slice(0, sign).trim() === '') {
    return fail(`Falta el lado izquierdo del «=» ${at(sign)}.`, sign);
  }
  if (source.slice(sign + 1).trim() === '') {
    return fail(`Falta el lado derecho del «=» ${at(sign)}.`, sign);
  }
  const lhs = parseSide(source, 0, sign);
  if (!lhs.ok) return lhs;
  const rhs = parseSide(source, sign + 1, source.length);
  if (!rhs.ok) return rhs;

  // lhs − (rhs); with rhs = 0, f is lhs itself (no "− 0"). A lone number,
  // variable or function call needs no parentheses.
  const isZero = isConstantNode(rhs.node) && rhs.node.value === 0;
  const simple =
    isConstantNode(rhs.node) ||
    isSymbolNode(rhs.node) ||
    isFunctionNode(rhs.node);
  const node = isZero
    ? lhs.node
    : new OperatorNode('-', 'subtract', [
        lhs.node,
        simple ? rhs.node : new ParenthesisNode(rhs.node),
      ]);
  return {
    ok: true,
    node,
    tex: node.toTex(),
    equationTex: `${lhs.node.toTex()} = ${rhs.node.toTex()}`,
    errors: [],
  };
}
