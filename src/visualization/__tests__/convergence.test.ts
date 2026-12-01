import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  convergenceTraces,
  isDiverging,
  logRange,
  plottableErrors,
} from '@/visualization/convergence';

type Loose = Record<string, unknown>;
const field = (trace: unknown, key: string) => (trace as Loose)[key];

describe('isDiverging', () => {
  it('is false while the error goes down', () => {
    expect(isDiverging([null, 1, 0.5, 0.25, 0.1])).toBe(false);
  });

  it('is true when the error grows in each of the last 3 iterations', () => {
    expect(isDiverging([null, 1, 0.5, 0.8, 1.6, 3.2])).toBe(true);
  });

  it('ignores a single bump', () => {
    expect(isDiverging([null, 1, 0.5, 0.6, 0.3, 0.1])).toBe(false);
    expect(isDiverging([null, 1, 2, 3])).toBe(false);
  });

  it('is true when the last error is not finite', () => {
    expect(isDiverging([null, 1, Number.POSITIVE_INFINITY])).toBe(true);
    expect(isDiverging([null, 1, Number.NaN])).toBe(true);
  });

  it('never flags a non-increasing sequence', () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: 1e-12, max: 1e6, noNaN: true }), {
          minLength: 1,
        }),
        (values) => {
          const decreasing = [...values].sort((a, b) => b - a);
          expect(isDiverging([null, ...decreasing])).toBe(false);
        },
      ),
    );
  });
});

describe('plottableErrors', () => {
  it('keeps only finite positive errors, with their k', () => {
    expect(plottableErrors([null, 0.5, 0, Number.NaN, 1e-3])).toEqual({
      k: [1, 4],
      error: [0.5, 1e-3],
    });
  });
});

describe('logRange', () => {
  it('covers the errors and the tolerance with room', () => {
    // log10(3) ≈ 0.48 → up to 10¹; tolerance 1e-6 → down to 10⁻⁷.
    expect(logRange([null, 3, 0.02], 1e-6)).toEqual([-7, 1]);
  });
});

describe('convergenceTraces', () => {
  const errors = [null, 1, 0.1, 0.01];

  it('draws the error, the tolerance line and the current step', () => {
    const [error, tolerance, current] = convergenceTraces(errors, 1e-3, 2);
    expect(field(error, 'x')).toEqual([1, 2, 3]);
    expect(field(error, 'y')).toEqual([1, 0.1, 0.01]);
    expect(field(tolerance, 'y')).toEqual([1e-3, 1e-3]);
    expect(field(tolerance, 'x')).toEqual([0, 3]);
    expect(field(tolerance, 'name')).toBe('Tolerancia (0.001)');
    expect([field(current, 'x'), field(current, 'y')]).toEqual([[2], [0.1]]);
  });

  it('omits the current marker at k = 0, which has no error', () => {
    expect(convergenceTraces(errors, 1e-3, 0)).toHaveLength(2);
  });

  it('turns red when diverging', () => {
    const [normal] = convergenceTraces(errors, 1e-3, 1);
    const [diverging] = convergenceTraces(errors, 1e-3, 1, { diverging: true });
    expect((field(normal, 'line') as Loose).color).not.toBe(
      (field(diverging, 'line') as Loose).color,
    );
  });
});
