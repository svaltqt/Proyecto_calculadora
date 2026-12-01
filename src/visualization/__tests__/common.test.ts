import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  autoRange,
  equalSpans,
  lineTrace2D,
  linspace,
  type PlotRange,
  planeTrace,
  pointTrace,
  surfaceTrace,
  trajectoryTrace,
} from '@/visualization/common';

/** Plotly traces are loosely typed; tests read their arrays directly. */
type Loose = Record<string, unknown>;
const grid = (trace: unknown, key: string) =>
  (trace as Loose)[key] as number[][];
const list = (trace: unknown, key: string) => (trace as Loose)[key] as number[];

const cube: Required<PlotRange> = { x: [-5, 5], y: [-4, 6], z: [-3, 3] };

describe('linspace', () => {
  it('includes both ends', () => {
    expect(linspace([0, 1], 5)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(linspace([2, 2], 1)).toEqual([2]);
  });
});

describe('planeTrace', () => {
  it('builds a resolution × resolution surface', () => {
    const trace = planeTrace(2, -3, 1, 3, cube, { resolution: 8, name: 'f₁' });
    for (const key of ['x', 'y', 'z']) {
      expect(grid(trace, key)).toHaveLength(8);
      for (const row of grid(trace, key)) expect(row).toHaveLength(8);
    }
    expect((trace as Loose).name).toBe('f₁');
    expect((trace as Loose).type).toBe('surface');
  });

  it('satisfies ax + by + cz = d at every grid point', () => {
    const coefficient = fc.double({ min: -10, max: 10, noNaN: true });
    fc.assert(
      fc.property(
        coefficient,
        coefficient,
        coefficient,
        coefficient,
        (a, b, c, d) => {
          fc.pre(Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) > 1e-3);
          const trace = planeTrace(a, b, c, d, cube, { resolution: 5 });
          const [x, y, z] = ['x', 'y', 'z'].map((key) => grid(trace, key));
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) {
              const lhs = a * x[i][j] + b * y[i][j] + c * z[i][j];
              expect(Math.abs(lhs - d)).toBeLessThanOrEqual(
                1e-9 * (1 + Math.abs(d)),
              );
            }
          }
        },
      ),
    );
  });

  it('draws a vertical plane (c = 0) by solving for x or y', () => {
    // 4x - y = 2: no z, solved for x; z spans the whole z range.
    const trace = planeTrace(4, -1, 0, 2, cube, { resolution: 4 });
    const [x, y, z] = ['x', 'y', 'z'].map((key) => grid(trace, key));
    expect(z.flat().every(Number.isFinite)).toBe(true);
    expect(Math.min(...z.flat())).toBe(-3);
    expect(Math.max(...z.flat())).toBe(3);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        expect(4 * x[i][j] - y[i][j]).toBeCloseTo(2, 12);
      }
    }
  });

  it('keeps the free axes inside the range', () => {
    // Solved for z (largest |c|): x and y run over their ranges.
    const trace = planeTrace(1, 1, 10, 0, cube, { resolution: 3 });
    expect(grid(trace, 'x')[0]).toEqual([-5, 0, 5]);
    expect(grid(trace, 'y').map((row) => row[0])).toEqual([-4, 1, 6]);
  });

  it('rejects 0x + 0y + 0z = d', () => {
    expect(() => planeTrace(0, 0, 0, 1, cube)).toThrow('no define un plano');
  });
});

describe('lineTrace2D', () => {
  it('draws ax + by = d across the x range', () => {
    const trace = lineTrace2D(1, 2, 4, { x: [-2, 6], y: [-10, 10] });
    const [x, y] = [list(trace, 'x'), list(trace, 'y')];
    expect(x).toEqual([-2, 6]);
    x.forEach((value, i) => {
      expect(value + 2 * y[i]).toBeCloseTo(4, 12);
    });
  });

  it('draws a vertical line by solving for x', () => {
    const trace = lineTrace2D(3, 0, 6, { x: [-5, 5], y: [-1, 1] });
    expect(list(trace, 'x')).toEqual([2, 2]);
    expect(list(trace, 'y')).toEqual([-1, 1]);
  });
});

describe('surfaceTrace', () => {
  it('evaluates f on the grid', () => {
    const trace = surfaceTrace(
      (x, y) => x + 10 * y,
      { x: [0, 2], y: [0, 1] },
      3,
    );
    expect(list(trace, 'x')).toEqual([0, 1, 2]);
    expect(list(trace, 'y')).toEqual([0, 0.5, 1]);
    expect(grid(trace, 'z')).toEqual([
      [0, 1, 2],
      [5, 6, 7],
      [10, 11, 12],
    ]);
  });

  it('leaves gaps where f is not finite, never NaN or Infinity', () => {
    const trace = surfaceTrace(
      (x, y) => Math.log(x) + 1 / y,
      { x: [-1, 1], y: [-1, 1] },
      5,
    );
    const z = grid(trace, 'z').flat();
    expect(z).toContain(null);
    expect(z.every((value) => value === null || Number.isFinite(value))).toBe(
      true,
    );
    // ln(1) + 1/1 = 1 at the corner (1, 1).
    expect(grid(trace, 'z')[4][4]).toBe(1);
  });

  it('turns a throwing f into a gap', () => {
    const trace = surfaceTrace(
      () => {
        throw new Error('boom');
      },
      { x: [0, 1], y: [0, 1] },
      2,
    );
    expect(grid(trace, 'z')).toEqual([
      [null, null],
      [null, null],
    ]);
  });
});

describe('trajectoryTrace', () => {
  const path = [
    [0, 0, 0],
    [1, 2, 0.5],
    [3, 1, 1],
  ];

  it('joins the points and highlights the current one', () => {
    const [line, current] = trajectoryTrace(path, 1);
    expect(list(line, 'x')).toEqual([0, 1, 3]);
    expect(list(line, 'z')).toEqual([0, 0.5, 1]);
    expect((line as Loose).type).toBe('scatter3d');
    expect([
      list(current, 'x'),
      list(current, 'y'),
      list(current, 'z'),
    ]).toEqual([[1], [2], [0.5]]);
    expect((current as Loose).name).toBe('Paso k = 1');
  });

  it('clamps the current index and works in 2D', () => {
    const [line, current] = trajectoryTrace(
      [
        [0, 0],
        [1, 1],
      ],
      9,
    );
    expect((line as Loose).type).toBe('scatter');
    expect(list(current, 'x')).toEqual([1]);
    expect(trajectoryTrace([], 0)).toEqual([]);
  });
});

describe('pointTrace', () => {
  it('marks a 3D point', () => {
    const trace = pointTrace([4, 2, 1]);
    expect([list(trace, 'x'), list(trace, 'y'), list(trace, 'z')]).toEqual([
      [4],
      [2],
      [1],
    ]);
    expect((trace as Loose).name).toBe('Solución');
  });
});

describe('equalSpans', () => {
  it('widens every axis to the longest span around its center', () => {
    expect(equalSpans({ x: [0, 4], y: [1, 2], z: [-1, 1] })).toEqual({
      x: [0, 4],
      y: [-0.5, 3.5],
      z: [-2, 2],
    });
    expect(equalSpans({ x: [0, 1], y: [0, 3] })).toEqual({
      x: [-1, 2],
      y: [0, 3],
    });
  });
});

describe('autoRange', () => {
  it('pads the span of the points by the margin', () => {
    expect(
      autoRange(
        [
          [0, 0, 0],
          [4, 2, 1],
        ],
        0.25,
      ),
    ).toEqual({ x: [-1, 5], y: [-0.5, 2.5], z: [-0.25, 1.25] });
  });

  it('gives a flat axis some room and ignores non-finite values', () => {
    expect(
      autoRange([
        [1, 3],
        [Number.NaN, 3],
        [2, Number.POSITIVE_INFINITY],
      ]),
    ).toEqual({ x: [0.85, 2.15], y: [2, 4] });
  });

  it('always contains every point', () => {
    const point = fc.array(fc.double({ min: -1e3, max: 1e3, noNaN: true }), {
      minLength: 3,
      maxLength: 3,
    });
    fc.assert(
      fc.property(
        fc.array(point, { minLength: 1, maxLength: 20 }),
        (points) => {
          const range = autoRange(points);
          for (const [x, y, z] of points) {
            expect(x).toBeGreaterThanOrEqual(range.x[0]);
            expect(x).toBeLessThanOrEqual(range.x[1]);
            expect(y).toBeGreaterThanOrEqual(range.y[0]);
            expect(y).toBeLessThanOrEqual(range.y[1]);
            expect(z).toBeGreaterThanOrEqual(range.z?.[0] ?? Number.NaN);
            expect(z).toBeLessThanOrEqual(range.z?.[1] ?? Number.NaN);
          }
        },
      ),
    );
  });
});
