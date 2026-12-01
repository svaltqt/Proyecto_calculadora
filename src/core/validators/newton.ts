import { isSymbolNode, type MathNode } from 'mathjs';
import { z } from 'zod';
import { parseExpression } from '@/core/parsers/expression';
import type { ValidationResult, Vector } from '@/core/types';
import { maxIterSchema, tolSchema } from '@/core/validators/params';

/** Input of Newton-Raphson 2×2: f₁(x, y) = 0, f₂(x, y) = 0 as typed. */
export interface NewtonInput {
  /** [f₁, f₂] with the course notation (sen, ln, log, "=", x1/x2). */
  equations: [string, string];
  /** Initial point (x₀, y₀). */
  x0: Vector;
  /** Stop when max|xₖ₊₁ − xₖ| ≤ tol. */
  tol: number;
  maxIter: number;
}

export const EQUATION_NAMES = ['f₁', 'f₂'] as const;

/** Any JS number: NaN and ±Infinity are reported below with their position. */
const anyNumber = z.custom<number>((value) => typeof value === 'number', {
  error: 'Todos los valores deben ser números.',
});

const schema = z.object({
  equations: z.tuple([z.string(), z.string()], {
    error: 'El sistema debe tener exactamente dos ecuaciones, f₁ y f₂.',
  }),
  x0: z
    .array(anyNumber, {
      error: 'El punto inicial (x₀, y₀) debe ser un vector de números.',
    })
    .length(2, 'El punto inicial debe tener dos componentes, x₀ y y₀.'),
  tol: tolSchema,
  maxIter: maxIterSchema,
});

/** Variables (x, y) that appear in f. */
export function usedVariables(node: MathNode): Set<string> {
  const names = new Set<string>();
  for (const child of node.filter((n) => isSymbolNode(n))) {
    if (isSymbolNode(child) && (child.name === 'x' || child.name === 'y')) {
      names.add(child.name);
    }
  }
  return names;
}

/**
 * HU-24: both expressions are valid mathjs after the course rewrites, use
 * only x and y, and (x₀, y₀) are finite numbers; tol and maxIter as in the
 * other iterative methods. A system where some equation or some variable
 * is missing has a Jacobian that is singular everywhere, so it is blocked.
 */
export function validateNewton(input: NewtonInput): ValidationResult {
  const errors: string[] = [];
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const seen = new Set<string>();
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString() ?? '';
      if (seen.has(field)) continue;
      seen.add(field);
      errors.push(issue.message);
    }
  }

  if (Array.isArray(input.x0)) {
    input.x0.forEach((value, i) => {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        errors.push(
          `${i === 0 ? 'x₀' : 'y₀'} no es un número finito: escribe un valor real.`,
        );
      }
    });
  }

  if (Array.isArray(input.equations) && input.equations.length === 2) {
    const used = new Set<string>();
    input.equations.forEach((text, i) => {
      const name = EQUATION_NAMES[i];
      const result = parseExpression(typeof text === 'string' ? text : '');
      if (!result.ok) {
        errors.push(`${name}: ${result.errors[0].message}`);
        return;
      }
      const variables = usedVariables(result.node);
      if (variables.size === 0) {
        errors.push(
          `${name} no depende de x ni de y: su fila del Jacobiano es cero, así que Newton no puede avanzar.`,
        );
      }
      for (const v of variables) used.add(v);
    });
    if (errors.length === 0) {
      for (const v of ['x', 'y']) {
        if (!used.has(v)) {
          errors.push(
            `Ninguna ecuación usa ${v}: la columna ∂/∂${v} del Jacobiano es cero y det(J) = 0 en todo punto.`,
          );
        }
      }
    }
  }

  return errors.length > 0
    ? { ok: false, errors: errors as [string, ...string[]], warnings: [] }
    : { ok: true, errors: [], warnings: [] };
}
