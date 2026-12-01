import { z } from 'zod';
import type { Matrix, ValidationResult, Vector } from '@/core/types';
import { tolSchema } from '@/core/validators/params';

export interface LuInput {
  A: Matrix;
  b: Vector;
  /** Tolerance for the verification ‖LU − A‖∞ and ‖Ax − b‖∞ (HU-16). */
  tol: number;
}

/**
 * Any JS number, NaN and ±Infinity included: z.number() would reject them
 * with a generic message, but validateLu reports them by row and column.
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
  tol: tolSchema,
});

/** Relative size under which a pivot counts as 0 (rounding noise). */
const ZERO_PIVOT = 1e-12;
/** Relative size under which a pivot is valid but loses precision. */
const SMALL_PIVOT = 1e-8;

export interface PivotProblem {
  /** 0-based row (and column) of the pivot u_ii. */
  row: number;
  value: number;
  /** 0-based row below with a nonzero entry in that column, to swap with. */
  swapWith: number | null;
}

/**
 * Runs Doolittle elimination without pivoting and reports the first pivot
 * that is 0 (relative to the size of A), or null when every pivot is usable.
 */
export function findZeroPivot(A: Matrix): PivotProblem | null {
  const n = A.length;
  const scale = Math.max(1, ...A.flat().map(Math.abs));
  const M = A.map((row) => [...row]);
  for (let p = 0; p < n; p++) {
    if (Math.abs(M[p][p]) <= ZERO_PIVOT * scale) {
      let swapWith: number | null = null;
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(M[q][p]) > ZERO_PIVOT * scale) {
          swapWith = q;
          break;
        }
      }
      return { row: p, value: M[p][p], swapWith };
    }
    for (let q = p + 1; q < n; q++) {
      const lambda = -M[q][p] / M[p][p];
      for (let j = p; j < n; j++) M[q][j] += lambda * M[p][j];
    }
  }
  return null;
}

/** Pivots that are not 0 but small enough to lose precision. */
function smallPivots(A: Matrix): { row: number; value: number }[] {
  const n = A.length;
  const scale = Math.max(1, ...A.flat().map(Math.abs));
  const M = A.map((row) => [...row]);
  const small: { row: number; value: number }[] = [];
  for (let p = 0; p < n; p++) {
    if (Math.abs(M[p][p]) <= SMALL_PIVOT * scale)
      small.push({ row: p, value: M[p][p] });
    for (let q = p + 1; q < n; q++) {
      const lambda = -M[q][p] / M[p][p];
      for (let j = p; j < n; j++) M[q][j] += lambda * M[p][j];
    }
  }
  return small;
}

const subscript = (i: number) =>
  String(i + 1).replace(/\d/g, (digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);

/**
 * Checks an LU input. Errors block the computation: shape, non-finite
 * values, the tolerance and a zero pivot (LU without pivoting cannot go on).
 * A tiny pivot only warns. Rows and columns in messages count from 1.
 */
export function validateLu(input: LuInput): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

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
  const { A, b } = input;
  const n = Array.isArray(A) ? A.length : 0;

  if (Array.isArray(A)) {
    A.forEach((row, i) => {
      if (Array.isArray(row) && row.length !== n) {
        errors.push(
          `A debe ser cuadrada: la fila ${i + 1} tiene ${row.length} ${row.length === 1 ? 'elemento' : 'elementos'} y A tiene ${n} filas.`,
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
  if (Array.isArray(b)) {
    if (b.length !== n) {
      errors.push(
        `b debe tener ${n} elementos, pero tiene ${b.length} ${b.length === 1 ? 'elemento' : 'elementos'}.`,
      );
    }
    b.forEach((value, i) => {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        errors.push(`El elemento ${i + 1} de b no es un número finito.`);
      }
    });
  }

  if (errors.length === 0) {
    const zero = findZeroPivot(A);
    if (zero) {
      const k = zero.row + 1;
      const swap =
        zero.swapWith === null
          ? ' Ninguna fila de abajo tiene un valor distinto de 0 en esa columna: A es singular (det(A) = 0) y el sistema no tiene solución única.'
          : ` Intercambia la fila ${k} con la fila ${zero.swapWith + 1} y vuelve a intentarlo.`;
      errors.push(
        `El pivote u${subscript(zero.row)}${subscript(zero.row)} es 0 en la fila ${k}: LU sin pivoteo no puede continuar, porque habría que dividir entre 0.${swap}`,
      );
    } else {
      for (const { row, value } of smallPivots(A)) {
        warnings.push(
          `El pivote u${subscript(row)}${subscript(row)} = ${value.toExponential(2)} en la fila ${row + 1} es casi 0: el resultado puede perder precisión.`,
        );
      }
    }
  }

  return errors.length > 0
    ? { ok: false, errors: errors as [string, ...string[]], warnings }
    : { ok: true, errors: [], warnings };
}
