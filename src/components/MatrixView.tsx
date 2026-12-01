import { formatNumber } from '@/core/format';
import type { Matrix, Vector } from '@/core/types';

interface MatrixViewProps {
  matrix: Matrix;
  /** Shown after a separator line, as in [A | b]. */
  rhs?: Vector;
  decimals: number;
  /** Cells to highlight, 0-based; column n is rhs. */
  highlight?: [number, number][];
  /** Cells to style as multipliers of L, 0-based. */
  multipliers?: [number, number][];
  /** Accessible name of the table. */
  label: string;
}

/** Integers as typed (−2, 10); other values with the chosen decimals. */
export function formatEntry(value: number, decimals: number): string {
  return Number.isInteger(value)
    ? String(value)
    : formatNumber(value, decimals);
}

/** A matrix between brackets, read-only. */
export function MatrixView({
  matrix,
  rhs,
  decimals,
  highlight = [],
  multipliers = [],
  label,
}: MatrixViewProps) {
  const n = matrix[0]?.length ?? 0;
  const marked = new Set(highlight.map(([i, j]) => `${i},${j}`));
  const multiplier = new Set(multipliers.map(([i, j]) => `${i},${j}`));
  const cell = (value: number, i: number, j: number) => {
    const isMarked = marked.has(`${i},${j}`);
    const isMultiplier = multiplier.has(`${i},${j}`);
    return (
      <td
        key={j}
        className={`px-2 py-1 text-right font-mono tabular-nums ${j === n ? 'border-ink/50 border-l-2 pl-3' : ''} ${
          isMarked ? 'rounded-sm bg-accent-soft font-semibold' : ''
        } ${isMultiplier ? 'text-accent italic' : ''}`}
      >
        {formatEntry(value, decimals)}
      </td>
    );
  };

  return (
    <div className="overflow-x-auto">
      <div className="relative inline-block px-2 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:border-ink before:border-y-2 before:border-l-2 after:absolute after:inset-y-0 after:right-0 after:w-1.5 after:border-ink after:border-y-2 after:border-r-2">
        <table className="border-collapse text-sm">
          <caption className="sr-only">{label}</caption>
          <tbody>
            {matrix.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, not items
              <tr key={i}>
                {row.map((value, j) => cell(value, i, j))}
                {rhs && cell(rhs[i], i, n)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
