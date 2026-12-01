export type Matrix = number[][];
export type Vector = number[];

/** Ax = b */
export interface LinearSystem {
  A: Matrix;
  b: Vector;
}

/**
 * Outcome of a validator. Errors block the computation; warnings are shown
 * but let it run. Messages are user-facing, so they are written in Spanish.
 */
export type ValidationResult =
  | { ok: true; errors: []; warnings: string[] }
  | { ok: false; errors: [string, ...string[]]; warnings: string[] };

/**
 * One row of an iteration table. `values` holds one number per column,
 * keyed by column name (e.g. 'x1', 'x2' or 'f1', 'detJ').
 * `error` is null for k = 0, where there is no previous iterate.
 */
export interface IterationRow<TColumn extends string = string> {
  k: number;
  values: Record<TColumn, number>;
  error: number | null;
}

/** A column of an iteration table: which value to show and its header. */
export interface IterationColumn<TColumn extends string = string> {
  key: TColumn;
  label: string;
}

/** Outcome of a verifier: ok is true when residual < tolerance. */
export interface VerificationResult {
  ok: boolean;
  residual: number;
  tolerance: number;
}

/** What every method algorithm returns. */
export interface MethodResult<TSolution, TStep> {
  solution: TSolution;
  steps: TStep[];
  warnings: string[];
  converged: boolean;
  iterations: number;
}

/**
 * One term-by-term step of forward or backward substitution.
 * `index` is 0-based; `formula` is LaTeX with the actual numbers substituted.
 */
export interface SubstitutionStep {
  index: number;
  formula: string;
  value: number;
}

export interface SubstitutionResult {
  solution: Vector;
  steps: SubstitutionStep[];
}

/** `failingRows` holds the 0-based rows where |a_ii| <= sum of |a_ij|, j != i. */
export interface DiagonalDominance {
  dominant: boolean;
  failingRows: number[];
}
