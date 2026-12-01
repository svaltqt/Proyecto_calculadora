function formatNonFinite(x: number): string | null {
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '-∞';
  return null;
}

/**
 * Short form for parameters and residuals: 3 significant digits, in
 * scientific notation when very small or very large. 1e-6, 0.5, 3.21e-10.
 */
export function formatCompact(x: number): string {
  const special = formatNonFinite(x);
  if (special !== null) return special;
  if (x === 0) return '0';
  const rounded = Number(x.toPrecision(3));
  const abs = Math.abs(rounded);
  return abs < 1e-3 || abs >= 1e6 ? rounded.toExponential() : String(rounded);
}
