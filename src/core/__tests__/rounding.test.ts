import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { makeRounder, NO_ROUNDING, roundTo } from '@/core/math/rounding';

describe('roundTo', () => {
  it('rounds half away from zero, as by hand', () => {
    expect(roundTo(2.5, 0)).toBe(3);
    expect(roundTo(-2.5, 0)).toBe(-3);
    expect(roundTo(2.03597, 4)).toBe(2.036);
    expect(roundTo(-0.53604, 4)).toBe(-0.536);
  });

  it('rounds 1.005 up, although it is stored as 1.00499…', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
  });

  it('never returns −0 and keeps non-finite values', () => {
    expect(Object.is(roundTo(-0.00001, 2), 0)).toBe(true);
    expect(roundTo(Number.POSITIVE_INFINITY, 2)).toBe(Number.POSITIVE_INFINITY);
    expect(Number.isNaN(roundTo(Number.NaN, 2))).toBe(true);
  });

  it('stays within half a unit of the last decimal and is idempotent', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),
        fc.integer({ min: 0, max: 8 }),
        (x, d) => {
          const r = roundTo(x, d);
          expect(Math.abs(r - x)).toBeLessThanOrEqual(
            0.5 * 10 ** -d + 1e-9 * Math.abs(x),
          );
          expect(roundTo(r, d)).toBe(r);
        },
      ),
    );
  });
});

describe('makeRounder', () => {
  it('does nothing when disabled', () => {
    expect(makeRounder(NO_ROUNDING)(1.23456789)).toBe(1.23456789);
    expect(makeRounder()(Math.PI)).toBe(Math.PI);
  });

  it('rounds to the given decimals when enabled', () => {
    expect(makeRounder({ enabled: true, decimals: 3 })(1.23456)).toBe(1.235);
  });
});
