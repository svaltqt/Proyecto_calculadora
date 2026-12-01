import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { iterationRowsToTable, toCSV, toTSV } from '@/core/export';
import { formatNumber } from '@/core/format';
import type { IterationColumn, IterationRow } from '@/core/types';

const columns: IterationColumn<'x1' | 'x2'>[] = [
  { key: 'x1', label: 'x₁' },
  { key: 'x2', label: 'x₂' },
];

const rows: IterationRow<'x1' | 'x2'>[] = [
  { k: 0, values: { x1: 0, x2: 0 }, error: null },
  { k: 1, values: { x1: 1.75, x2: -0.666666 }, error: 1.75 },
  { k: 2, values: { x1: 1.8333, x2: -0.5 }, error: 0.00004 },
];

/** Minimal RFC 4180 parser, only to check that toCSV round-trips. */
function parseCSV(text: string): string[][] {
  const table: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\r' && text[i + 1] === '\n') {
      row.push(cell);
      table.push(row);
      row = [];
      cell = '';
      i++;
    } else {
      cell += char;
    }
  }
  row.push(cell);
  table.push(row);
  return table;
}

describe('formatNumber', () => {
  it('uses the given number of decimals', () => {
    expect(formatNumber(1.75, 4)).toBe('1.7500');
    expect(formatNumber(-0.666666, 4)).toBe('-0.6667');
    expect(formatNumber(2, 6)).toBe('2.000000');
    expect(formatNumber(0, 4)).toBe('0.0000');
    expect(formatNumber(-0, 4)).toBe('0.0000');
  });

  it('switches to scientific notation for tiny or huge values', () => {
    expect(formatNumber(0.0000123456, 4)).toBe('1.2346e-5');
    expect(formatNumber(1234567, 2)).toBe('1.23e+6');
    expect(formatNumber(0.001, 4)).toBe('0.0010');
  });

  it('names values that are not finite', () => {
    expect(formatNumber(Number.NaN, 4)).toBe('NaN');
    expect(formatNumber(Number.NEGATIVE_INFINITY, 4)).toBe('-∞');
  });

  it('stays within half a unit of the last decimal', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1e-3, max: 1e6, noNaN: true, maxExcluded: true }),
        fc.constantFrom(4, 6, 8, 10),
        (x, decimals) => {
          const error = Math.abs(Number(formatNumber(x, decimals)) - x);
          expect(error).toBeLessThanOrEqual(0.5 * 10 ** -decimals + 1e-9 * x);
        },
      ),
    );
  });
});

describe('iterationRowsToTable', () => {
  it('builds the header and formats each row', () => {
    expect(iterationRowsToTable(rows, columns, 4)).toEqual([
      ['k', 'x₁', 'x₂', 'Error'],
      ['0', '0.0000', '0.0000', ''],
      ['1', '1.7500', '-0.6667', '1.7500'],
      ['2', '1.8333', '-0.5000', '4.0000e-5'],
    ]);
  });

  it('uses a custom error label', () => {
    expect(iterationRowsToTable([], columns, 4, '‖Δx‖∞')).toEqual([
      ['k', 'x₁', 'x₂', '‖Δx‖∞'],
    ]);
  });
});

describe('toTSV', () => {
  it('separates cells with tabs and rows with line breaks', () => {
    expect(
      toTSV([
        ['k', 'x₁'],
        ['0', '1.5'],
      ]),
    ).toBe('k\tx₁\n0\t1.5');
  });

  it('replaces tabs and line breaks inside a cell', () => {
    expect(toTSV([['a\tb', 'c\nd']])).toBe('a b\tc d');
  });

  it('keeps one line per row and one tab-separated cell per column', () => {
    fc.assert(
      fc.property(
        fc.array(fc.array(fc.string(), { minLength: 2, maxLength: 2 }), {
          minLength: 1,
        }),
        (table) => {
          const lines = toTSV(table).split('\n');
          expect(lines).toHaveLength(table.length);
          for (const line of lines) expect(line.split('\t')).toHaveLength(2);
        },
      ),
    );
  });
});

describe('toCSV', () => {
  it('quotes cells with commas, quotes or line breaks', () => {
    expect(
      toCSV([
        ['k', 'nota'],
        ['1', 'a, b'],
        ['2', 'dijo "hola"'],
      ]),
    ).toBe('k,nota\r\n1,"a, b"\r\n2,"dijo ""hola"""');
  });

  it('round-trips through a CSV parser', () => {
    fc.assert(
      fc.property(
        fc.array(fc.array(fc.string(), { minLength: 3, maxLength: 3 }), {
          minLength: 1,
        }),
        (table) => {
          expect(parseCSV(toCSV(table))).toEqual(table);
        },
      ),
    );
  });
});
