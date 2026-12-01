import { isFunctionNode, isSymbolNode, type MathNode, parse } from 'mathjs';
import { latexNumber } from '@/core/latex';
import {
  EXPRESSION_CONSTANTS,
  EXPRESSION_FUNCTIONS,
  prepareExpression,
} from '@/core/parsers/expression';
import { parseDecimal } from '@/core/parsers/number';
import type { Vector } from '@/core/types';

/**
 * A number written as an expression, for the initial point x⁽⁰⁾ (HU-05):
 * 0.5, 1,5, pi/9, π/6, sqrt(2), 2e-3. `tex` is how it was understood.
 */
export type NumericExpressionResult =
  | { ok: true; value: number; tex: string }
  | { ok: false; error: string };

const CONSTANTS = new Set<string>(EXPRESSION_CONSTANTS);
const FUNCTIONS = new Set<string>(EXPRESSION_FUNCTIONS);

const EXAMPLES = 'por ejemplo 0.5, pi/9 o sqrt(2)';

function fail(error: string): NumericExpressionResult {
  return { ok: false, error };
}

/** The first name that is neither pi, e nor a palette function, if any. */
function strayName(node: MathNode): string | null {
  for (const child of node.filter(
    (n) => isSymbolNode(n) || isFunctionNode(n),
  )) {
    if (isFunctionNode(child)) {
      if (!FUNCTIONS.has(child.fn.name)) return child.fn.name;
    } else if (isSymbolNode(child)) {
      if (!CONSTANTS.has(child.name) && !FUNCTIONS.has(child.name)) {
        return child.name;
      }
    }
  }
  return null;
}

/**
 * Reads a number or a constant expression with the notation of the course
 * (π, sen, ln, log, **). Variables are not allowed. Errors are in Spanish.
 */
export function parseNumericExpression(raw: string): NumericExpressionResult {
  const source = raw.trim();
  if (source === '') return fail('Escribe un valor.');

  const plain = parseDecimal(source);
  if (plain !== null)
    return { ok: true, value: plain, tex: latexNumber(plain) };

  if (source.includes('=')) {
    return fail(`Escribe solo un valor, sin «=»: ${EXAMPLES}.`);
  }

  let node: MathNode;
  try {
    node = parse(prepareExpression(source).text);
  } catch {
    return fail(
      `No se entiende «${source}». Escribe un número o una expresión, ${EXAMPLES}.`,
    );
  }

  const stray = strayName(node);
  if (stray !== null) {
    return fail(
      `«${stray}» no es un número ni una función disponible: usa números, pi, e y funciones como sqrt(…), sin(…) o ln(…).`,
    );
  }

  let value: unknown;
  try {
    value = node.evaluate();
  } catch {
    return fail(`No se pudo calcular «${source}».`);
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fail(`«${source}» no da un número real finito.`);
  }
  return { ok: true, value, tex: node.toTex() };
}

export interface InitialVectorReading {
  /** null while some component is invalid. */
  values: Vector | null;
  checks: NumericExpressionResult[];
}

/** Reads every component of x⁽⁰⁾ as typed. */
export function readInitialVector(texts: string[]): InitialVectorReading {
  const checks = texts.map(parseNumericExpression);
  const values = checks.every((check) => check.ok)
    ? checks.map((check) => (check.ok ? check.value : 0))
    : null;
  return { values, checks };
}

/** x⁽⁰⁾ = 0 with n components. */
export function zeroInitialVector(n: number): string[] {
  return new Array<string>(n).fill('0');
}

/** Changes n keeping the components that still fit; new ones start at 0. */
export function resizeInitialVector(texts: string[], n: number): string[] {
  return Array.from({ length: n }, (_, i) => texts[i] ?? '0');
}
