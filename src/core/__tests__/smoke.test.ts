import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

describe('smoke', () => {
  it('runs a deterministic test', () => {
    expect(0.1 + 0.2).toBeCloseTo(0.3, 10);
  });

  it('runs a fast-check property', () => {
    fc.assert(
      fc.property(
        fc.double({ noNaN: true, noDefaultInfinity: true }),
        (x) => Math.abs(x) >= 0,
      ),
    );
  });
});
