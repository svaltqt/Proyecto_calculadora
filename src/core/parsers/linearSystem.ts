import { derivative, isSymbolNode, type MathNode, parse } from 'mathjs';
import type { LinearSystem } from '@/core/types';
import { describeVariables, variableNames } from '@/core/variables';

/** Names mathjs may use inside a coefficient, like sqrt(2)x or pi x. */
const ALLOWED_NAMES = new Set([
  'pi',
  'e',
  'sqrt',
  'abs',
  'exp',
  'log',
  'log10',
  'sin',
  'cos',
  'tan',
]);

export interface ParsedEquation {
  /** One coefficient per variable, moved to the left of the "=". */
  coefficients: number[];
  /** Constant moved to the right of the "=". */
  rhs: number;
}

export type EquationResult =
  | ({ ok: true } & ParsedEquation)
  | { ok: false; message: string };

export interface EquationError {
  /** 1-based line in the text; absent when the error is about the whole text. */
  line?: number;
  message: string;
}

export type LinearSystemResult =
  | { ok: true; system: LinearSystem }
  | { ok: false; errors: EquationError[] };

/**
 * Splits one side of an equation into terms with their sign:
 * "2x - 3y + 1" → ["2x", "- 3y", "+ 1"]. Signs inside parentheses, after
 * * / ^ or in a number like 1e-3 do not split.
 */
export function splitTerms(side: string): string[] {
  const terms: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < side.length; i++) {
    const char = side[i];
    if (char === '(') depth++;
    else if (char === ')') depth--;
    if (depth !== 0 || (char !== '+' && char !== '-')) continue;

    let p = i - 1;
    while (p >= start && side[p] === ' ') p--;
    if (p < start) continue; // leading sign of the term
    if ('*/^(+-'.includes(side[p])) continue; // unary sign, e.g. 2*-x
    const isExponent =
      /[eE]/.test(side[i - 1] ?? '') &&
      /\d/.test(side[i - 2] ?? '') &&
      /\d/.test(side[i + 1] ?? '');
    if (isExponent) continue;

    terms.push(side.slice(start, i));
    start = i;
  }
  terms.push(side.slice(start));
  return terms.map((term) => term.trim()).filter((term) => term !== '');
}

const TOKEN =
  /(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)/g;

/** "xy" → ["x", "y"] when it is a run of variable names; null otherwise. */
function splitVariables(identifier: string, names: string[]): string[] | null {
  if (identifier === '') return [];
  // Longest match first, so x12 is not read as x1 followed by 2.
  const sorted = [...names].sort((a, b) => b.length - a.length);
  for (const name of sorted) {
    if (identifier.startsWith(name)) {
      const rest = splitVariables(identifier.slice(name.length), names);
      if (rest) return [name, ...rest];
    }
  }
  return null;
}

/**
 * Makes implicit products explicit for mathjs (3xy → 3x*y) and rejects names
 * that are neither variables nor allowed functions.
 */
function prepareTerm(
  term: string,
  names: string[],
): { ok: true; text: string } | { ok: false; message: string } {
  let unknown: string | null = null;
  const text = term.replace(TOKEN, (match, number: string | undefined) => {
    if (number !== undefined) return match;
    if (names.includes(match) || ALLOWED_NAMES.has(match)) return match;
    const parts = splitVariables(match, names);
    if (parts) return parts.join('*');
    unknown ??= match;
    return match;
  });
  if (unknown !== null) {
    return {
      ok: false,
      message: `La variable «${unknown}» no está permitida: usa ${describeVariables(names)}.`,
    };
  }
  return { ok: true, text };
}

function usesVariables(node: MathNode, names: string[]): boolean {
  return (
    node.filter((child) => isSymbolNode(child) && names.includes(child.name))
      .length > 0
  );
}

function evaluateNumber(node: MathNode, scope: Record<string, number>) {
  try {
    const value: unknown = node.evaluate(scope);
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** Points where a partial derivative is sampled to see if it is constant. */
const PROBES = [0.37, -1.91, 2.43];

/**
 * True when the derivative is the same number everywhere. It may still
 * mention a variable, as d/dx (x*0) = 1*0 + x*0. Sampling replaces mathjs'
 * symbolic simplify, which is about 200 times slower.
 */
function isConstantSlope(
  slope: MathNode,
  names: string[],
  atZero: number | null,
): boolean {
  if (!usesVariables(slope, names)) return true;
  if (atZero === null) return false;
  return PROBES.every((_, k) => {
    const scope = Object.fromEntries(
      names.map((name, i) => [name, PROBES[(k + i) % PROBES.length] * (i + 1)]),
    );
    const value = evaluateNumber(slope, scope);
    return (
      value !== null &&
      Math.abs(value - atZero) <= 1e-12 * Math.max(1, Math.abs(atZero))
    );
  });
}

type TermResult =
  | { ok: true; coefficients: number[]; constant: number }
  | { ok: false; message: string };

function parseTerm(term: string, names: string[]): TermResult {
  const prepared = prepareTerm(term, names);
  if (!prepared.ok) return prepared;

  let node: MathNode;
  try {
    node = parse(prepared.text);
  } catch {
    return { ok: false, message: `No se entiende «${term}».` };
  }

  const zeros = Object.fromEntries(names.map((name) => [name, 0]));
  const coefficients = names.map(() => 0);
  for (const [j, name] of names.entries()) {
    if (!usesVariables(node, [name])) continue;
    let slope: MathNode;
    try {
      // Unsimplified, so decimals stay exact (0.1, not 1/10).
      slope = derivative(node, name, { simplify: false });
    } catch {
      return { ok: false, message: `El término «${term}» no es lineal.` };
    }
    // Linear in every variable iff each partial derivative is constant.
    const value = evaluateNumber(slope, zeros);
    if (!isConstantSlope(slope, names, value)) {
      return { ok: false, message: `El término «${term}» no es lineal.` };
    }
    if (value === null) {
      return {
        ok: false,
        message: `El término «${term}» no da un coeficiente numérico finito.`,
      };
    }
    coefficients[j] = value;
  }

  let constant: number | null;
  try {
    constant = evaluateNumber(node, zeros);
  } catch {
    constant = null;
  }
  if (constant === null) {
    return {
      ok: false,
      message: `El término «${term}» no da un valor numérico finito.`,
    };
  }
  return { ok: true, coefficients, constant };
}

/** "2x + 3y - z = 5" with names x, y, z → coefficients [2, 3, -1], rhs 5. */
export function parseEquation(text: string, names: string[]): EquationResult {
  const sides = text.split('=');
  if (sides.length === 1) return { ok: false, message: 'Falta el signo «=».' };
  if (sides.length > 2) {
    return { ok: false, message: 'Hay más de un signo «=».' };
  }
  const [left, right] = sides;
  if (left.trim() === '') {
    return { ok: false, message: 'Falta el lado izquierdo del «=».' };
  }
  if (right.trim() === '') {
    return { ok: false, message: 'Falta el lado derecho del «=».' };
  }

  const coefficients = names.map(() => 0);
  let rhs = 0;
  for (const [side, sign] of [
    [left, 1],
    [right, -1],
  ] as const) {
    for (const term of splitTerms(side)) {
      const result = parseTerm(term, names);
      if (!result.ok) return result;
      result.coefficients.forEach((c, j) => {
        coefficients[j] += sign * c;
      });
      rhs -= sign * result.constant;
    }
  }
  // Avoid -0 from moving terms across the "=".
  return {
    ok: true,
    coefficients: coefficients.map((c) => c + 0),
    rhs: rhs + 0,
  };
}

/** One equation per line; blank lines are ignored. Variables depend on n. */
export function parseLinearSystem(text: string, n: number): LinearSystemResult {
  const names = variableNames(n);
  const errors: EquationError[] = [];
  const A: number[][] = [];
  const b: number[] = [];

  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    const result = parseEquation(line, names);
    if (result.ok) {
      A.push(result.coefficients);
      b.push(result.rhs);
    } else {
      errors.push({ line: index + 1, message: result.message });
    }
  });

  const count = lines.filter((line) => line.trim() !== '').length;
  if (count !== n) {
    errors.push({
      message: `Hay ${count} ${count === 1 ? 'ecuación' : 'ecuaciones'}; un sistema de ${n}×${n} necesita ${n}.`,
    });
  }
  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, system: { A, b } };
}

function termText(coefficient: number, name: string): string {
  const abs = Math.abs(coefficient);
  return abs === 1 ? name : `${abs}${name}`;
}

/** Inverse of parseLinearSystem: 4x - y + z = 7, one line per row. */
export function systemToEquations({ A, b }: LinearSystem): string {
  const names = variableNames(A.length);
  return A.map((row, i) => {
    const terms = row
      .map((c, j) => ({ c, name: names[j] }))
      .filter(({ c }) => c !== 0);
    const lhs =
      terms.length === 0
        ? '0'
        : terms
            .map(({ c, name }, k) => {
              const body = termText(c, name);
              if (k === 0) return c < 0 ? `-${body}` : body;
              return c < 0 ? ` - ${body}` : ` + ${body}`;
            })
            .join('');
    return `${lhs} = ${b[i]}`;
  }).join('\n');
}
