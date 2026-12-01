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
