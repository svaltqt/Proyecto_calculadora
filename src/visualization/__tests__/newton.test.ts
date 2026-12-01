import { describe, expect, it } from 'vitest';
import {
  buildNewtonSystem,
  type NewtonSystem,
  newton,
} from '@/core/math/newton';
import {
  lineInRange,
  NEXT_POINT_NAME,
  newtonErrors,
  newtonRange,
  newtonScene,
  newtonZRange,
  PATH_NAME,
  surfaceName,
  tangentName,
  tangentZeroName,
  zeroContour,
  zeroCurveName,
} from '@/visualization/newton';

type Loose = Record<string, unknown>;
const field = (trace: unknown, key: string) => (trace as Loose)[key];
const named = (traces: unknown[], name: string) =>
  traces.find((trace) => field(trace, 'name') === name);
const names = (traces: unknown[]) => traces.map((t) => field(t, 'name'));

function build(equations: [string, string]): NewtonSystem {
  const system = buildNewtonSystem(equations);
  if (!system) throw new Error('Las ecuaciones deben ser válidas.');
  return system;
}

/** N-1 of docs/ejercicios-curso.md. */
const N1 = build(['x^2 + x*y - 10 = 0', 'y + 3x*y^2 = 57']);
const result = newton(N1, { x0: [1.5, 3.5], tol: 1e-6, maxIter: 50 });
const last = result.steps.length - 1;

describe('newtonScene (HU-26)', () => {
  it('at step k < last: surfaces, z = 0, zero curves, tangent planes and their cut', () => {
    const { traces } = newtonScene(N1, result, 0);
    expect(names(traces)).toEqual(
      expect.arrayContaining([
        surfaceName(0),
        surfaceName(1),
        'Plano z = 0',
        zeroCurveName(0),
        zeroCurveName(1),
        tangentName(0),
        tangentName(1),
        tangentZeroName(0),
        tangentZeroName(1),
        NEXT_POINT_NAME,
        PATH_NAME,
        'Paso k = 0',
        'Solución aproximada',
      ]),
    );
    const surfaces = traces.filter((t) => field(t, 'type') === 'surface');
    // f₁, f₂, z = 0 and the two tangent planes.
    expect(surfaces).toHaveLength(5);
  });

  it('the tangent lines on z = 0 cross at (xₖ₊₁, yₖ₊₁)', () => {
    for (const k of [0, 1, 2]) {
      const { traces } = newtonScene(N1, result, k);
      const next = result.steps[k].update?.next;
      if (!next) throw new Error('Debe haber un paso siguiente.');
      expect(field(named(traces, NEXT_POINT_NAME), 'x')).toEqual([next[0]]);
      const { F, J, x } = result.steps[k];
      // Both tangent planes are 0 at xₖ₊₁.
      for (const i of [0, 1]) {
        const value =
          F[i] + J[i][0] * (next[0] - x[0]) + J[i][1] * (next[1] - x[1]);
        expect(Math.abs(value)).toBeLessThan(1e-9);
      }
      // And each dashed line ends inside the range on that same line.
      const line = named(traces, tangentZeroName(0));
      const xs = field(line, 'x') as number[];
      const ys = field(line, 'y') as number[];
      for (const p of [0, 1]) {
        const value =
          F[0] + J[0][0] * (xs[p] - x[0]) + J[0][1] * (ys[p] - x[1]);
        expect(Math.abs(value)).toBeLessThan(1e-9);
      }
    }
  });

  it('at the last step there are no tangent planes', () => {
    const { traces } = newtonScene(N1, result, last);
    expect(named(traces, tangentName(0))).toBeUndefined();
    expect(named(traces, NEXT_POINT_NAME)).toBeUndefined();
  });

  it('draws the path on z = 0 up to k, ending at the solution', () => {
    for (const k of [0, 2, last]) {
      const path = named(newtonScene(N1, result, k).traces, PATH_NAME);
      expect(field(path, 'x')).toHaveLength(k + 1);
      expect(field(path, 'z')).toEqual(new Array(k + 1).fill(0));
    }
    const path = named(newtonScene(N1, result, last).traces, PATH_NAME);
    expect((field(path, 'x') as number[]).at(-1)).toBeCloseTo(2, 10);
    expect((field(path, 'y') as number[]).at(-1)).toBeCloseTo(3, 10);
  });

  it('keeps the automatic range at every step, around the trajectory', () => {
    const first = newtonScene(N1, result, 0);
    const end = newtonScene(N1, result, last);
    expect(first.range).toEqual(end.range);
    for (const { x } of result.steps) {
      expect(x[0]).toBeGreaterThan(end.range.x[0]);
      expect(x[0]).toBeLessThan(end.range.x[1]);
      expect(x[1]).toBeGreaterThan(end.range.y[0]);
      expect(x[1]).toBeLessThan(end.range.y[1]);
    }
    expect(end.range.z[0]).toBeLessThanOrEqual(0);
    expect(end.range.z[1]).toBeGreaterThanOrEqual(0);
  });

  it('accepts a range set by hand', () => {
    const range = {
      x: [0, 4] as [number, number],
      y: [1, 5] as [number, number],
    };
    const scene = newtonScene(N1, result, 1, { range });
    expect(scene.range.x).toEqual([0, 4]);
    expect(scene.range.y).toEqual([1, 5]);
    const surface = named(scene.traces, surfaceName(0));
    expect((field(surface, 'x') as number[])[0]).toBe(0);
  });
});

describe('zeroContour', () => {
  it('finds the circle x² + y² = 4 with points on it', () => {
    const range = {
      x: [-3, 3] as [number, number],
      y: [-3, 3] as [number, number],
    };
    const segments = zeroContour((x, y) => x * x + y * y - 4, range, 40);
    expect(segments.length).toBeGreaterThan(40);
    for (const segment of segments) {
      for (const [x, y] of segment) {
        expect(Math.abs(Math.hypot(x, y) - 2)).toBeLessThan(0.02);
      }
    }
  });

  it('does not draw a pole (1/x) as a zero curve', () => {
    const range = {
      x: [-1.05, 1] as [number, number],
      y: [-1, 1] as [number, number],
    };
    expect(zeroContour((x) => 1 / x, range, 20)).toEqual([]);
  });

  it('skips cells where f is not real', () => {
    const range = {
      x: [-2, 2] as [number, number],
      y: [-2, 2] as [number, number],
    };
    const ln = build(['ln(x*y) - 0', 'x - y']);
    const segments = zeroContour((x, y) => ln.evaluateF([x, y])[0], range, 30);
    expect(segments.length).toBeGreaterThan(0);
    for (const [[x, y]] of segments) expect(x * y).toBeGreaterThan(0);
  });
});

describe('helpers', () => {
  it('lineInRange clips a·x + b·y = c to the range', () => {
    const range = {
      x: [0, 2] as [number, number],
      y: [0, 2] as [number, number],
    };
    // + 0 turns −0 (from 0 / −1) into 0.
    const ends = lineInRange(1, -1, 0, range)?.map((p) => p.map((v) => v + 0));
    expect(ends).toEqual([
      [0, 0],
      [2, 2],
    ]);
    expect(lineInRange(1, 0, 5, range)).toBeNull();
    expect(lineInRange(0, 0, 1, range)).toBeNull();
  });

  it('newtonRange gives both axes the same span, at least 2', () => {
    const range = newtonRange(result);
    expect(range.x[1] - range.x[0]).toBeCloseTo(range.y[1] - range.y[0], 12);
    expect(range.x[1] - range.x[0]).toBeGreaterThan(2 - 1e-12);
  });

  it('newtonZRange contains 0', () => {
    const [low, high] = newtonZRange(N1, newtonRange(result));
    expect(low).toBeLessThanOrEqual(0);
    expect(high).toBeGreaterThanOrEqual(0);
  });

  it('newtonErrors gives the error per k, null at k = 0', () => {
    const errors = newtonErrors(result);
    expect(errors[0]).toBeNull();
    expect(errors).toHaveLength(result.steps.length);
  });
});
