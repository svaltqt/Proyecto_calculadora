import { formatNumber } from '@/core/format';
import type { IterationColumn, IterationRow } from '@/core/types';

/**
 * Header plus one line per row, with the numbers formatted as in the table.
 * The error of k = 0 (null) is an empty cell.
 */
export function iterationRowsToTable<TColumn extends string>(
  rows: IterationRow<TColumn>[],
  columns: IterationColumn<TColumn>[],
  decimals: number,
  errorLabel = 'Error',
): string[][] {
  const header = ['k', ...columns.map((column) => column.label), errorLabel];
  const body = rows.map((row) => [
    String(row.k),
    ...columns.map((column) => formatNumber(row.values[column.key], decimals)),
    row.error === null ? '' : formatNumber(row.error, decimals),
  ]);
  return [header, ...body];
}

/** Tab-separated text that pastes into Excel or Google Sheets as cells. */
export function toTSV(table: string[][]): string {
  return table
    .map((row) => row.map((cell) => cell.replace(/[\t\r\n]+/g, ' ')).join('\t'))
    .join('\n');
}

function csvCell(cell: string): string {
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

/** RFC 4180 CSV: cells with commas, quotes or line breaks go in quotes. */
export function toCSV(table: string[][]): string {
  return table.map((row) => row.map(csvCell).join(',')).join('\r\n');
}
