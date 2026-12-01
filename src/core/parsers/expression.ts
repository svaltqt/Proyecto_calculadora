import { isFunctionNode, isSymbolNode, type MathNode, parse } from 'mathjs';

/** Variables of a 2×2 nonlinear system. */
export const EXPRESSION_VARIABLES = ['x', 'y'] as const;
export const EXPRESSION_CONSTANTS = ['pi', 'e'] as const;
/** Functions of the palette as mathjs names. `ln` is accepted and becomes `log`. */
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

const VARIABLES = new Set<string>(EXPRESSION_VARIABLES);
const CONSTANTS = new Set<string>(EXPRESSION_CONSTANTS);
const FUNCTIONS = new Set<string>([...EXPRESSION_FUNCTIONS, 'ln']);

export interface ExpressionError {
  message: string;
  /** 0-based index in the text as typed; the message shows it 1-based. */
  position?: number;
}

export type ExpressionResult =
  | { ok: true; node: MathNode; tex: string; errors: [] }
  | { ok: false; node: null; tex: null; errors: [ExpressionError] };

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
 * each character came from so errors can point at the typed text.
 * - "**" → "^", "π" → "pi", a decimal comma 0,5 → 0.5
 * - "ln(" → "log(" (natural log in mathjs); "log10(" is kept
 * - runs of x and y are products: "xy" → "x y", "3xy" → "3x y"
 * - a variable or constant before "(" multiplies it: "x(y+1)" → "x*(y+1)"
 */
function scan(source: string): Scan {
  let text = '';
  const map: number[] = [];
  const identifiers: Identifier[] = [];
  let badChar: Scan['badChar'] = null;
  const emit = (chars: string, origin: number) => {
    text += chars;
    for (let k = 0; k < chars.length; k++) map.push(origin);
  };

  let i = 0;
  while (i < source.length) {
    const rest = source.slice(i);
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
      const call = nextNonSpace(source, i + length) === '(';
      identifiers.push({ name: word, start: i, call });
      // Keep it apart from a previous name: "πx" must not become "pix".
      if (/[A-Za-z0-9_]$/.test(text)) emit(' ', i);
      if (word === 'ln') {
        emit('log', i);
      } else if (/^[xy]+$/.test(word)) {
        for (let k = 0; k < word.length; k++)
          emit(k === 0 ? word[k] : ` ${word[k]}`, i + k);
      } else {
        emit(word, i);
      }
      const multiplies = /^[xy]+$/.test(word) || CONSTANTS.has(word);
      if (multiplies && call) emit('*', i + length);
      i += length;
      continue;
    }
    if (!ALLOWED_CHAR.test(source[i]))
      badChar ??= { char: source[i], index: i };
    emit(source[i], i);
    i++;
  }
  map.push(source.length);
  return { text, map, identifiers, badChar };
}

export function prepareExpression(source: string): PreparedExpression {
  const { text, map } = scan(source);
  return { text, map };
}

const at = (index: number) => `en la posición ${index + 1}`;

function fail(message: string, position?: number): ExpressionResult {
  return { ok: false, node: null, tex: null, errors: [{ message, position }] };
}

/** Index of the "(" that is never closed, if any. */
function unclosedParenthesis(source: string): number | null {
  const open: number[] = [];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '(') open.push(i);
    else if (source[i] === ')') open.pop();
  }
  return open.at(-1) ?? null;
}

/** Spanish version of a mathjs syntax error, pointing at the typed text. */
function translate(error: unknown, source: string, map: number[]) {
  const raw = error instanceof Error ? error.message : String(error);
  const char = (error as { char?: number }).char;
  const index =
    typeof char === 'number'
      ? map[Math.min(Math.max(char - 1, 0), map.length - 1)]
      : undefined;
  const where = index === undefined ? '' : ` ${at(index)}`;

  if (/Parenthesis \) expected/.test(raw)) {
    const open = unclosedParenthesis(source);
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

/**
 * Parses f(x, y) as typed in the assisted editor. Only x, y, pi, e and the
 * palette functions are allowed; errors are in Spanish with a position.
 */
export function parseExpression(source: string): ExpressionResult {
  if (source.trim() === '') return fail('Escribe una expresión.');

  const { text, map, identifiers, badChar } = scan(source);
  if (badChar) {
    return badChar.char === '='
      ? fail(
          `Quita el «=» ${at(badChar.index)}: escribe solo f(x, y); la ecuación es f(x, y) = 0.`,
          badChar.index,
        )
      : fail(
          `El carácter «${badChar.char}» no está permitido ${at(badChar.index)}.`,
          badChar.index,
        );
  }

  for (const { name, start, call } of identifiers) {
    if (FUNCTIONS.has(name)) {
      if (!call) {
        return fail(
          `«${name}» necesita paréntesis ${at(start)}: escribe ${name}(…).`,
          start,
        );
      }
      continue;
    }
    if (VARIABLES.has(name) || CONSTANTS.has(name) || /^[xy]+$/.test(name)) {
      continue;
    }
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
    return translate(error, source, map);
  }

  // Defense in depth: every symbol and function in the tree must be allowed.
  const stray = node.filter((child) => {
    if (isFunctionNode(child)) return !FUNCTIONS.has(child.fn.name);
    if (isSymbolNode(child)) {
      return (
        !VARIABLES.has(child.name) &&
        !CONSTANTS.has(child.name) &&
        !FUNCTIONS.has(child.name)
      );
    }
    return false;
  });
  if (stray.length > 0) return fail('No se entiende la expresión.');

  return { ok: true, node, tex: node.toTex(), errors: [] };
}
