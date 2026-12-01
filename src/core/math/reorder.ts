import { isStrictlyDiagonallyDominant } from '@/core/math/matrix';
import type { LinearSystem, Matrix } from '@/core/types';

/**
 * HU-30: reorder the rows of Ax = b so that A becomes strictly diagonally
 * dominant, as done in class before iterating. Shared by Jacobi and
 * Gauss-Seidel/SOR.
 */
export interface RowReordering {
  /** order[i] = 0-based original row placed at position i. */
  order: number[];
  /** Row swaps that lead to `order`, applied one after the other (0-based). */
  swaps: [number, number][];
  /** In Spanish, e.g. "Intercambia las filas 2 y 3." */
  explanation: string;
}

export type DominanceSearch =
  | { status: 'already-dominant' }
  | { status: 'found'; reordering: RowReordering }
  | { status: 'none' };

/** Row r can sit at position i: |a_ri| > Σ_{j≠i} |a_rj|. */
function dominantAt(row: number[], i: number): boolean {
  const offDiagonal = row.reduce(
    (sum, a, j) => (j === i ? sum : sum + Math.abs(a)),
    0,
  );
  return Math.abs(row[i]) > offDiagonal;
}

/**
 * The swaps that turn the identity order into `order`: at each position,
 * bring the row that belongs there.
 */
export function swapsForOrder(order: number[]): [number, number][] {
  const current = order.map((_, i) => i);
  const swaps: [number, number][] = [];
  for (let i = 0; i < order.length; i++) {
    if (current[i] === order[i]) continue;
    const j = current.indexOf(order[i]);
    [current[i], current[j]] = [current[j], current[i]];
    swaps.push([i, j]);
  }
  return swaps;
}

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const rowName = (i: number) =>
  `f${String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)])}`;

/** "Intercambia las filas 1 y 3; después, las filas 2 y 3. Nuevo orden: …" */
export function describeReordering(order: number[]): string {
  const swaps = swapsForOrder(order);
  if (swaps.length === 0) return 'El orden de las filas no cambia.';
  const pairs = swaps.map(([i, j]) => `${i + 1} y ${j + 1}`);
  const first = `Intercambia las filas ${pairs[0]}`;
  const rest = pairs.slice(1).map((pair) => `después, las filas ${pair}`);
  const sentence = `${[first, ...rest].join('; ')}.`;
  if (swaps.length === 1) return sentence;
  return `${sentence} Nuevo orden: ${order.map(rowName).join(', ')}.`;
}

/**
 * Tries the row permutations in lexicographic order and returns the first
 * one that is strictly diagonally dominant. A backtracking search that only
 * places a row where it dominates is equivalent and stops early: with
 * n ≤ 6 there are at most 720 permutations.
 */
export function findDominantOrder(A: Matrix): DominanceSearch {
  if (isStrictlyDiagonallyDominant(A).dominant) {
    return { status: 'already-dominant' };
  }
  const n = A.length;
  const order: number[] = [];
  const used = new Array<boolean>(n).fill(false);

  const place = (i: number): boolean => {
    if (i === n) return true;
    for (let r = 0; r < n; r++) {
      if (used[r] || !dominantAt(A[r], i)) continue;
      used[r] = true;
      order.push(r);
      if (place(i + 1)) return true;
      order.pop();
      used[r] = false;
    }
    return false;
  };

  if (!place(0)) return { status: 'none' };
  return {
    status: 'found',
    reordering: {
      order,
      swaps: swapsForOrder(order),
      explanation: describeReordering(order),
    },
  };
}

/** A and b reordered together: row i of the result is row order[i]. */
export function applyRowOrder(
  { A, b }: LinearSystem,
  order: number[],
): LinearSystem {
  return {
    A: order.map((r) => [...A[r]]),
    b: order.map((r) => b[r]),
  };
}
