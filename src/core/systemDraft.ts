import { parseDecimal } from '@/core/parsers/number';
import type { LinearSystem, Matrix } from '@/core/types';

/**
 * What the user typed in the augmented-matrix grid: n rows of n + 1 cells,
 * the last one being b. Kept as text so invalid input can be shown as typed.
 */
export type Draft = string[][];

export type CellState = 'ok' | 'empty' | 'invalid';

export interface DraftReading {
  /** null until every cell holds a number. */
  system: LinearSystem | null;
  /** Number per cell, or null when empty or invalid. */
  values: (number | null)[][];
  states: CellState[][];
  emptyCount: number;
  invalidCount: number;
}

export function emptyDraft(n: number): Draft {
  return Array.from({ length: n }, () => new Array<string>(n + 1).fill(''));
}

/** Changes n keeping every value that still fits; b stays in the last column. */
export function resizeDraft(cells: Draft, n: number): Draft {
  const oldN = cells.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => {
      if (j === n) return cells[i]?.[oldN] ?? '';
      return j < oldN ? (cells[i]?.[j] ?? '') : '';
    }),
  );
}

export function draftFromSystem({ A, b }: LinearSystem): Draft {
  return A.map((row, i) => [...row.map(String), String(b[i])]);
}

/** A becomes the identity; b is kept. */
export function identityDraft(cells: Draft): Draft {
  const n = cells.length;
  return cells.map((row, i) =>
    row.map((cell, j) => {
      if (j === n) return cell;
      return i === j ? '1' : '0';
    }),
  );
}

/**
 * Tridiagonal, strictly diagonally dominant example (4 on the diagonal, -1
 * next to it) whose solution is x = (1, 2, …, n).
 */
export function exampleDraft(n: number): Draft {
  const A: Matrix = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i === j) return 4;
      return Math.abs(i - j) === 1 ? -1 : 0;
    }),
  );
  const b = A.map((row) => row.reduce((sum, a, j) => sum + a * (j + 1), 0));
  return draftFromSystem({ A, b });
}

export function readDraft(cells: Draft): DraftReading {
  let emptyCount = 0;
  let invalidCount = 0;
  const states: CellState[][] = [];
  const values = cells.map((row, i) => {
    states[i] = [];
    return row.map((cell, j) => {
      if (cell.trim() === '') {
        emptyCount++;
        states[i][j] = 'empty';
        return null;
      }
      const value = parseDecimal(cell);
      states[i][j] = value === null ? 'invalid' : 'ok';
      if (value === null) invalidCount++;
      return value;
    });
  });

  const complete = emptyCount === 0 && invalidCount === 0;
  const system = complete
    ? {
        A: values.map((row) => row.slice(0, -1) as number[]),
        b: values.map((row) => row.at(-1) as number),
      }
    : null;
  return { system, values, states, emptyCount, invalidCount };
}

/**
 * Splits a block copied from Excel or Google Sheets (tab-separated) into
 * cells. Text without tabs is split on spaces, so "4 -1 1 7" also works.
 * Decimal commas are left as typed; readDraft accepts them.
 */
export function parsePastedTable(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length > 0 && lines.at(-1)?.trim() === '') lines.pop();
  const byTabs = text.includes('\t');
  return lines.map((line) =>
    byTabs
      ? line.split('\t').map((cell) => cell.trim())
      : line.trim().split(/\s+/),
  );
}

/** Writes a pasted block starting at (row, col); whatever falls outside is dropped. */
export function applyPaste(
  cells: Draft,
  row: number,
  col: number,
  block: string[][],
): Draft {
  return cells.map((cellsRow, i) =>
    cellsRow.map((cell, j) => block[i - row]?.[j - col] ?? cell),
  );
}
