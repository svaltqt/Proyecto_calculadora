import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { matVec } from '@/core/math/matrix';
import {
  applyPaste,
  draftFromSystem,
  emptyDraft,
  exampleDraft,
  identityDraft,
  parsePastedTable,
  readDraft,
  resizeDraft,
} from '@/core/systemDraft';

describe('emptyDraft and resizeDraft', () => {
  it('builds n rows of n + 1 empty cells', () => {
    expect(emptyDraft(2)).toEqual([
      ['', '', ''],
      ['', '', ''],
    ]);
  });

  it('keeps values and b when growing', () => {
    expect(
      resizeDraft(
        [
          ['4', '-1', '7'],
          ['1', '3', '2'],
        ],
        3,
      ),
    ).toEqual([
      ['4', '-1', '', '7'],
      ['1', '3', '', '2'],
      ['', '', '', ''],
    ]);
  });

  it('keeps the top-left block and b when shrinking', () => {
    expect(
      resizeDraft(
        [
          ['1', '2', '3', '10'],
          ['4', '5', '6', '11'],
          ['7', '8', '9', '12'],
        ],
        2,
      ),
    ).toEqual([
      ['1', '2', '10'],
      ['4', '5', '11'],
    ]);
  });

  it('growing and shrinking back returns the same draft', () => {
    const draft = fc.integer({ min: 2, max: 6 }).chain((n) =>
      fc.array(fc.array(fc.string(), { minLength: n + 1, maxLength: n + 1 }), {
        minLength: n,
        maxLength: n,
      }),
    );
    fc.assert(
      fc.property(draft, fc.integer({ min: 0, max: 4 }), (cells, extra) => {
        const n = cells.length;
        expect(resizeDraft(resizeDraft(cells, n + extra), n)).toEqual(cells);
      }),
    );
  });
});

describe('readDraft', () => {
  it('reads a complete draft, with decimal commas', () => {
    const reading = readDraft([
      ['4', '-1', '7'],
      ['0,5', '3', '2'],
    ]);
    expect(reading.system).toEqual({
      A: [
        [4, -1],
        [0.5, 3],
      ],
      b: [7, 2],
    });
    expect(reading.emptyCount).toBe(0);
    expect(reading.invalidCount).toBe(0);
  });

  it('marks empty and invalid cells and returns no system', () => {
    const reading = readDraft([
      ['4', 'abc', '7'],
      ['', '3', '2'],
    ]);
    expect(reading.system).toBeNull();
    expect(reading.states).toEqual([
      ['ok', 'invalid', 'ok'],
      ['empty', 'ok', 'ok'],
    ]);
    expect(reading.values).toEqual([
      [4, null, 7],
      [null, 3, 2],
    ]);
    expect(reading.emptyCount).toBe(1);
    expect(reading.invalidCount).toBe(1);
  });

  it('round-trips any system through draftFromSystem', () => {
    const value = fc
      .double({ noNaN: true, noDefaultInfinity: true })
      .map((x) => (Object.is(x, -0) ? 0 : x));
    const system = fc.integer({ min: 2, max: 6 }).chain((n) =>
      fc.record({
        A: fc.array(fc.array(value, { minLength: n, maxLength: n }), {
          minLength: n,
          maxLength: n,
        }),
        b: fc.array(value, { minLength: n, maxLength: n }),
      }),
    );
    fc.assert(
      fc.property(system, (s) => {
        expect(readDraft(draftFromSystem(s)).system).toEqual(s);
      }),
    );
  });
});

describe('identityDraft and exampleDraft', () => {
  it('sets A to the identity and keeps b', () => {
    expect(
      identityDraft([
        ['4', '', '7'],
        ['x', '3', ''],
      ]),
    ).toEqual([
      ['1', '0', '7'],
      ['0', '1', ''],
    ]);
  });

  it('builds an example whose solution is 1, 2, …, n', () => {
    for (let n = 2; n <= 6; n++) {
      const system = readDraft(exampleDraft(n)).system;
      expect(system).not.toBeNull();
      if (!system) return;
      const x = Array.from({ length: n }, (_, i) => i + 1);
      expect(matVec(system.A, x)).toEqual(system.b);
    }
  });
});

describe('paste', () => {
  it('splits a tab-separated block from Excel', () => {
    expect(parsePastedTable('4\t-1\t7\r\n1\t3\t2\r\n')).toEqual([
      ['4', '-1', '7'],
      ['1', '3', '2'],
    ]);
  });

  it('splits on spaces when there are no tabs', () => {
    expect(parsePastedTable('  4  -1 0,5 7 \n1 3 2 2')).toEqual([
      ['4', '-1', '0,5', '7'],
      ['1', '3', '2', '2'],
    ]);
  });

  it('writes the block from the focused cell and drops what does not fit', () => {
    expect(
      applyPaste(emptyDraft(2), 1, 1, [
        ['5', '6', '7'],
        ['8', '9', '10'],
      ]),
    ).toEqual([
      ['', '', ''],
      ['', '5', '6'],
    ]);
  });
});
