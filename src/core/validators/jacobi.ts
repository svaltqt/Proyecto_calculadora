import { z } from 'zod';
import { isStrictlyDiagonallyDominant } from '@/core/math/matrix';
import { findDominantOrder } from '@/core/math/reorder';
import type { Matrix, ValidationResult, Vector } from '@/core/types';
import { maxIterSchema, tolSchema } from '@/core/validators/params';

/** Input of an iterative method for Ax = b (Jacobi, Gauss-Seidel/SOR). */
export interface IterativeInput {
  A: Matrix;
  b: Vector;
  /** Initial point x⁽⁰⁾ (HU-05). */
  x0: Vector;
  /** Stop when max|xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ≤ tol. */
  tol: number;
  maxIter: number;
}

export type JacobiInput = IterativeInput;

/**
 * Any JS number, NaN and ±Infinity included: the checks below report them
 * by row and column instead of with a generic message.
 */
const anyNumber = z.custom<number>((value) => typeof value === 'number', {
  error: 'Todos los valores deben ser números.',
});

const shapeSchema = z.object({
  A: z
    .array(z.array(anyNumber), { error: 'A debe ser una matriz de números.' })
    .min(2, 'El sistema debe tener al menos 2 ecuaciones.')
    .max(6, 'El sistema puede tener como máximo 6 ecuaciones.'),
  b: z.array(anyNumber, { error: 'b debe ser un vector de números.' }),
  x0: z.array(anyNumber, {
    error: 'El punto inicial x⁽⁰⁾ debe ser un vector de números.',
  }),
  tol: tolSchema,
  maxIter: maxIterSchema,
});

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (i: number) =>
  String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);

const elements = (count: number) =>
  `${count} ${count === 1 ? 'elemento' : 'elementos'}`;

function rowList(rows: number[]): string {
  const names = rows.map((i) => String(i + 1));
  if (names.length === 1) return `la fila ${names[0]}`;
  return `las filas ${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}

/** Shape, finite values, sizes of b and x⁽⁰⁾, tol and maxIter. */
function shapeErrors(input: IterativeInput): string[] {
  const errors: string[] = [];
  const shape = shapeSchema.safeParse(input);
  if (!shape.success) {
    // One message per field: tol = 0 fails both "> 0" and ">= 1e-15".
    const seen = new Set<string>();
    for (const issue of shape.error.issues) {
      const field = issue.path.join('.');
      if (seen.has(field)) continue;
      seen.add(field);
      errors.push(issue.message);
    }
  }
  const { A, b, x0 } = input;
  const n = Array.isArray(A) ? A.length : 0;

  if (Array.isArray(A)) {
    A.forEach((row, i) => {
      if (Array.isArray(row) && row.length !== n) {
        errors.push(
          `A debe ser cuadrada: la fila ${i + 1} tiene ${elements(row.length)} y A tiene ${n} filas.`,
        );
      }
      row?.forEach((value, j) => {
        if (typeof value === 'number' && !Number.isFinite(value)) {
          errors.push(
            `El elemento de A en la fila ${i + 1}, columna ${j + 1} no es un número finito.`,
          );
        }
      });
    });
  }
  const vectors: [Vector, string][] = [
    [b, 'b'],
    [x0, 'x⁽⁰⁾'],
  ];
  for (const [vector, name] of vectors) {
    if (!Array.isArray(vector)) continue;
    if (vector.length !== n) {
      errors.push(
        `${name} debe tener ${n} elementos, pero tiene ${elements(vector.length)}.`,
      );
    }
    vector.forEach((value, i) => {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        errors.push(`El elemento ${i + 1} de ${name} no es un número finito.`);
      }
    });
  }
  return errors;
}

/**
 * Checks the input of an iterative method that divides by aᵢᵢ. Errors block
 * the computation: shape, non-finite values, tol, maxIter and a zero on the
 * diagonal. Without strict diagonal dominance it only warns (HU-17), and it
 * says whether reordering the rows fixes it (HU-30). Rows count from 1.
 */
export function validateIterative(
  input: IterativeInput,
  method: string,
): ValidationResult {
  const errors = shapeErrors(input);
  const warnings: string[] = [];

  if (errors.length === 0) {
    const { A } = input;
    const search = findDominantOrder(A);
    const reorderHint =
      search.status === 'found'
        ? ` Pulsa «Reordenar filas»: ${search.reordering.explanation}`
        : '';

    const zeros = A.map((row, i) => (row[i] === 0 ? i : -1)).filter(
      (i) => i >= 0,
    );
    for (const i of zeros) {
      errors.push(
        `a${sub(i)}${sub(i)} = 0 en la fila ${i + 1}: ${method} divide entre aᵢᵢ, así que no puede calcular.${
          reorderHint ||
          ' Intercambia esa fila con otra que tenga un valor distinto de 0 en esa columna.'
        }`,
      );
    }

    if (search.status !== 'already-dominant') {
      const { failingRows } = isStrictlyDiagonallyDominant(A);
      const why = `A no es estrictamente diagonal dominante: en ${rowList(failingRows)}, |aᵢᵢ| ≤ Σ|aᵢⱼ| (j ≠ i), así que ${method} puede no converger.`;
      warnings.push(
        search.status === 'found'
          ? `${why} Con otro orden de filas sí lo es.${reorderHint}`
          : `${why} Ninguna permutación de las filas la hace dominante; se calcula igual.`,
      );
    }
  }

  return errors.length > 0
    ? { ok: false, errors: errors as [string, ...string[]], warnings }
    : { ok: true, errors: [], warnings };
}

/** HU-17: preconditions of Jacobi. */
export function validateJacobi(input: JacobiInput): ValidationResult {
  return validateIterative(input, 'Jacobi');
}
