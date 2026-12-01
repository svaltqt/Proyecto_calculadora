import { describe, expect, it } from 'vitest';
import { jacobi } from '@/core/math/jacobi';
import { arrowHeadsTrace } from '@/visualization/common';
import { jacobiErrors, jacobiScene } from '@/visualization/jacobi';

type Loose = Record<string, unknown>;
const field = (trace: unknown, key: string) => (trace as Loose)[key];
const named = (traces: unknown[], name: string) =>
  traces.find((trace) => field(trace, 'name') === name);

const J2 = {
  A: [
    [10, 1, 2],
    [4, 6, -1],
    [-2, 3, 8],
  ],
  b: [3, 9, 51],
};
const options = { x0: [0, 0, 0], tol: 1e-6, maxIter: 100 };
const result = jacobi(J2, options);
const last = result.steps.length - 1;

describe('jacobiScene · n = 3', () => {
  it('draws 3 planes, the solution, the path, the current point and arrows', () => {
    const scene = jacobiScene(J2, result, last);
    expect(scene.kind).toBe('planes');
    if (scene.kind !== 'planes') return;
    expect(scene.traces.map((trace) => field(trace, 'type'))).toEqual([
      'surface',
      'surface',
      'surface',
      'scatter3d',
      'scatter3d',
      'scatter3d',
      'scatter3d',
    ]);
  });

  it('the path has k + 1 points and ends at the solution', () => {
    const scene = jacobiScene(J2, result, last);
    if (scene.kind !== 'planes') throw new Error('Debe dibujar planos.');
    const path = named(scene.traces, 'Trayectoria x⁽ᵏ⁾');
    const xs = field(path, 'x') as number[];
    const ys = field(path, 'y') as number[];
    const zs = field(path, 'z') as number[];
    expect(xs).toHaveLength(last + 1);
    expect([xs.at(-1), ys.at(-1), zs.at(-1)]).toEqual(result.solution.x);
    const [sx, sy, sz] = result.solution.x;
    expect(sx).toBeCloseTo(-1, 5);
    expect(sy).toBeCloseTo(3, 5);
    expect(sz).toBeCloseTo(5, 5);
    expect(field(named(scene.traces, 'Solución aproximada'), 'x')).toEqual([
      sx,
    ]);
  });

  it('follows the table: at step k the path stops at x⁽ᵏ⁾', () => {
    for (const k of [0, 1, 3]) {
      const scene = jacobiScene(J2, result, k);
      if (scene.kind !== 'planes') throw new Error('Debe dibujar planos.');
      const path = named(scene.traces, 'Trayectoria x⁽ᵏ⁾');
      expect(field(path, 'x')).toHaveLength(k + 1);
      const current = named(scene.traces, `Paso k = ${k}`);
      expect(field(current, 'x')).toEqual([result.steps[k].x[0]]);
    }
  });

  it('keeps the same range at every step and contains every iterate', () => {
    const first = jacobiScene(J2, result, 0);
    const end = jacobiScene(J2, result, last);
    if (first.kind !== 'planes' || end.kind !== 'planes') return;
    expect(first.range).toEqual(end.range);
    for (const { x } of result.steps) {
      (['x', 'y', 'z'] as const).forEach((axis, i) => {
        expect(x[i]).toBeGreaterThanOrEqual(end.range[axis][0]);
        expect(x[i]).toBeLessThanOrEqual(end.range[axis][1]);
      });
    }
  });
});

describe('jacobiScene · n = 2 and n > 3', () => {
  it('draws the lines and a 2D path for n = 2', () => {
    const system = {
      A: [
        [4, 1],
        [1, 3],
      ],
      b: [1, 2],
    };
    const r = jacobi(system, { ...options, x0: [0, 0] });
    const scene = jacobiScene(system, r, 2);
    expect(scene.kind).toBe('lines');
    if (scene.kind !== 'lines') return;
    expect(scene.range.z).toBeUndefined();
    expect(scene.traces.map((trace) => field(trace, 'type'))).toEqual([
      'scatter',
      'scatter',
      'scatter',
      'scatter',
      'scatter',
      'scatter',
    ]);
    expect(field(named(scene.traces, 'Trayectoria x⁽ᵏ⁾'), 'x')).toHaveLength(3);
  });

  it('has no picture for n > 3', () => {
    const A = [
      [4, 1, 0, 0],
      [1, 4, 1, 0],
      [0, 1, 4, 1],
      [0, 0, 1, 4],
    ];
    const system = { A, b: [1, 2, 3, 4] };
    const r = jacobi(system, { ...options, x0: [0, 0, 0, 0] });
    expect(jacobiScene(system, r, 1)).toEqual({ kind: 'none' });
  });

  it('frames only the first iterates of a divergent path and shows no solution', () => {
    const system = {
      A: [
        [1, 2],
        [3, 1],
      ],
      b: [3, 4],
    };
    const r = jacobi(system, { ...options, x0: [0, 0], maxIter: 40 });
    const scene = jacobiScene(system, r, 40);
    if (scene.kind !== 'lines') throw new Error('Debe dibujar rectas.');
    expect(named(scene.traces, 'Solución aproximada')).toBeUndefined();
    expect(scene.range.x[1]).toBeLessThan(1e4);
  });
});

describe('jacobiErrors', () => {
  it('gives the error per k, null at k = 0', () => {
    const errors = jacobiErrors(result);
    expect(errors[0]).toBeNull();
    expect(errors).toHaveLength(result.steps.length);
    expect(errors.at(-1)).toBeLessThanOrEqual(1e-6);
  });
});

describe('arrowHeadsTrace', () => {
  it('puts one head per moving segment, ending at the newer point', () => {
    const [heads] = arrowHeadsTrace(
      [
        [0, 0, 0],
        [2, 0, 0],
        [2, 0, 0],
        [2, 3, 0],
      ],
      { size: 0.5 },
    );
    const xs = field(heads, 'x') as (number | null)[];
    const ys = field(heads, 'y') as (number | null)[];
    // 2 moving segments × 2 barbs × (barb, tip, null).
    expect(xs).toHaveLength(12);
    // Barbs of the first head end at (2, 0, 0) and start behind it in x.
    expect([xs[1], ys[1]]).toEqual([2, 0]);
    expect(xs[0]).toBeCloseTo(1.5, 12);
    // The second head ends at (2, 3, 0) and starts behind it in y.
    expect([xs[7], ys[7]]).toEqual([2, 3]);
    expect(ys[6]).toBeCloseTo(2.5, 12);
  });

  it('keeps the head shorter than a short step', () => {
    const [heads] = arrowHeadsTrace(
      [
        [0, 0, 0],
        [0.1, 0, 0],
      ],
      { size: 1 },
    );
    expect((field(heads, 'x') as number[])[0]).toBeCloseTo(0.06, 12);
  });

  it('uses arrow markers in 2D and nothing without a segment', () => {
    const [arrows] = arrowHeadsTrace([
      [0, 0],
      [1, 1],
    ]);
    expect(field(arrows, 'type')).toBe('scatter');
    expect(arrowHeadsTrace([[0, 0, 0]])).toEqual([]);
  });
});
