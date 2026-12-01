import { formatCompact, formatNumber } from '@/core/format';
import type { IterationRow, LinearSystem } from '@/core/types';

/** Example LU-2 of docs/ejercicios-curso.md; its solution is (4, 2, 1). */
export const LU2: LinearSystem = {
  A: [
    [2, -3, 1],
    [-4, 9, 2],
    [6, -12, -2],
  ],
  b: [3, 4, -2],
};
export const LU2_SOLUTION = [4, 2, 1];
export const DEMO_TOLERANCE = 1e-3;

/** Rates of each component: |rate| < 1 converges, y overshoots (negative). */
export const CONVERGING_RATES = [0.6, -0.55, 0.7];
/** y moves away faster each step: a path that diverges. */
export const DIVERGING_RATES = [0.6, -1.25, 0.7];

/**
 * A made-up iterative path from (0, 0, 0): each component approaches the
 * solution (or moves away) at its own rate, so the plot and the table have
 * something to show before a real method exists.
 */
export function simulatedTrajectory(
  steps = 18,
  rates = CONVERGING_RATES,
): number[][] {
  return Array.from({ length: steps + 1 }, (_, k) =>
    LU2_SOLUTION.map((s, i) => s + (0 - s) * rates[i] ** k),
  );
}

export function trajectoryRows(
  points: number[][],
): IterationRow<'x' | 'y' | 'z'>[] {
  return points.map((point, k) => ({
    k,
    values: { x: point[0], y: point[1], z: point[2] },
    error:
      k === 0
        ? null
        : Math.max(
            ...point.map((value, i) => Math.abs(value - points[k - 1][i])),
          ),
  }));
}

/** Formula and sentences for the "¿Qué estoy viendo?" panel at step k. */
export function stepExplanation(
  points: number[][],
  k: number,
  tolerance: number,
): { tex: string; text: [string] | [string, string] } {
  // 6.9789e-4 → 6.9789 \times 10^{-4}, so KaTeX does not read "e − 4".
  const tex4 = (value: number) =>
    formatNumber(value, 4).replace(
      /e([+-])(\d+)/,
      (_, sign: string, exponent: string) =>
        ` \\times 10^{${sign === '-' ? '-' : ''}${exponent}}`,
    );
  const point = (p: number[]) => `\\left(${p.map(tex4).join(',\\ ')}\\right)`;
  const current = points[k];
  if (k === 0) {
    return {
      tex: `x^{(0)} = ${point(current)}`,
      text: [
        'Es el punto inicial x⁽⁰⁾: desde aquí empieza la trayectoria hacia la solución (4, 2, 1), donde se cortan los tres planos.',
      ],
    };
  }
  const change = Math.max(
    ...current.map((value, i) => Math.abs(value - points[k - 1][i])),
  );
  const tex = `\\begin{aligned} x^{(${k})} &= ${point(current)} \\\\ \\left\\| x^{(${k})} - x^{(${k - 1})} \\right\\|_\\infty &= ${tex4(change)} \\end{aligned}`;
  const first = `En el paso ${k} el punto se movió ${formatCompact(change)} respecto al paso anterior, en la coordenada que más cambió.`;
  return change < tolerance
    ? {
        tex,
        text: [
          first,
          `Ese cambio ya es menor que la tolerancia (${formatCompact(tolerance)}), así que el método se detendría aquí.`,
        ],
      }
    : { tex, text: [first] };
}
