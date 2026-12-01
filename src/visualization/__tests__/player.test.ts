import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { clampStep, playStart, stepDelayMs } from '@/visualization/player';

describe('stepDelayMs', () => {
  it('is shorter at higher speeds', () => {
    expect(stepDelayMs(0.5)).toBe(1800);
    expect(stepDelayMs(1)).toBe(900);
    expect(stepDelayMs(2)).toBe(450);
  });
});

describe('clampStep', () => {
  it('keeps the step inside [0, last]', () => {
    expect(clampStep(-3, 10)).toBe(0);
    expect(clampStep(4, 10)).toBe(4);
    expect(clampStep(12, 10)).toBe(10);
    expect(clampStep(2.6, 10)).toBe(3);
    expect(clampStep(Number.NaN, 10)).toBe(0);
    expect(clampStep(5, 0)).toBe(0);
  });

  it('always returns a whole step in range', () => {
    fc.assert(
      fc.property(
        fc.double(),
        fc.integer({ min: 0, max: 1000 }),
        (step, last) => {
          const result = clampStep(step, last);
          expect(Number.isInteger(result)).toBe(true);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThanOrEqual(last);
        },
      ),
    );
  });
});

describe('playStart', () => {
  it('restarts from 0 at the last step', () => {
    expect(playStart(10, 10)).toBe(0);
    expect(playStart(3, 10)).toBe(3);
  });
});
