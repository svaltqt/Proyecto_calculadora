/**
 * "Redondear como en clase" (HU-31): every intermediate result is rounded to
 * n decimals, so the app reproduces the numbers of a notebook. Shared by
 * LU, Jacobi, Gauss-Seidel/SOR and Newton.
 */
export interface RoundingOptions {
  enabled: boolean;
  decimals: number;
}

export const NO_ROUNDING: RoundingOptions = { enabled: false, decimals: 4 };

export type Rounder = (x: number) => number;

/**
 * Rounds half away from zero, as by hand: 2.5 → 3 and −2.5 → −3. A nudge of a
 * few ulps makes 1.005 (stored as 1.00499…) round up to 1.01, as on paper.
 */
export function roundTo(x: number, decimals: number): number {
  if (!Number.isFinite(x)) return x;
  const factor = 10 ** decimals;
  const rounded =
    Math.round(Math.abs(x) * factor * (1 + 4 * Number.EPSILON)) / factor;
  // + 0 turns −0 into 0.
  return Math.sign(x) * rounded + 0;
}

const identity: Rounder = (x) => x;

/** The rounding to apply after each operation: identity when disabled. */
export function makeRounder(options: RoundingOptions = NO_ROUNDING): Rounder {
  return options.enabled ? (x) => roundTo(x, options.decimals) : identity;
}
