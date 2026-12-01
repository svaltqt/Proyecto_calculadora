import { describe, expect, it } from 'vitest';
import { compareIterative } from '@/core/math/compareIterative';
import { jacobi } from '@/core/math/jacobi';
import { sor } from '@/core/math/sor';
import {
  comparisonTraces,
  JACOBI_OVERLAY_NAME,
  STAIRCASE_NAME,
  sorErrors,
  sorScene,
  staircasePath,
} from '@/visualization/sor';

type Loose = Record<string, unknown>;
const field = (trace: unknown, key: string) => (trace as Loose)[key];
const named = (traces: unknown[], name: string) =>
  traces.find((trace) => field(trace, 'name') === name);

/** SOR-1 of docs/ejercicios-curso.md. */
const SOR1 = {
  A: [
    [4, 3, 0],
    [3, 4, -1],
    [0, -1, 4],
  ],
  b: [24, 30, -24],
};
const options = { x0: [1, 1, 1], tol: 1e-6, maxIter: 100 };
const result = sor(SOR1, { ...options, omega: 1.25 });
const last = result.steps.length - 1;

describe('staircasePath (HU-21)', () => {
  it('has x⁽⁰⁾ plus n points per iteration and ends at x⁽ᵏ⁾', () => {
    for (const k of [0, 1, 2, last]) {
      const path = staircasePath(result, k);
      expect(path).toHaveLength(1 + 3 * k);
      expect(path.at(-1)).toEqual(result.steps[k].x);
    }
  });

  it('moves a single coordinate in each segment', () => {
    const path = staircasePath(result, last);
    for (let p = 1; p < path.length; p++) {
      const moved = path[p].filter((v, i) => v !== path[p - 1][i]);
      expect(moved.length).toBeLessThanOrEqual(1);
    }
  });

  it('overshoots with ω > 1: x₁ passes 3 in the first iteration', () => {
    // From x₁ = 1, Gauss-Seidel would give 5.25; SOR goes on to 6.3125.
    expect(staircasePath(result, 1)[1][0]).toBeCloseTo(6.3125, 12);
  });
});

describe('sorScene · n = 3', () => {
  it('draws 3 planes, the solution, the staircase, the current point and arrows', () => {
    const scene = sorScene(SOR1, result, last);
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
    const path = named(scene.traces, STAIRCASE_NAME);
    const xs = field(path, 'x') as number[];
    const ys = field(path, 'y') as number[];
    const zs = field(path, 'z') as number[];
    expect(xs).toHaveLength(1 + 3 * last);
    expect([xs.at(-1), ys.at(-1), zs.at(-1)]).toEqual(result.solution.x);
    const [sx, sy, sz] = result.solution.x;
    expect(sx).toBeCloseTo(3, 5);
    expect(sy).toBeCloseTo(4, 5);
    expect(sz).toBeCloseTo(-5, 5);
  });

  it('highlights x⁽ᵏ⁾ as "Paso k"', () => {
    const scene = sorScene(SOR1, result, 2);
    if (scene.kind !== 'planes') throw new Error('Debe dibujar planos.');
    expect(field(named(scene.traces, 'Paso k = 2'), 'x')).toEqual([
      result.steps[2].x[0],
    ]);
  });

  it('keeps the range at every step and contains every substep', () => {
    const first = sorScene(SOR1, result, 0);
    const end = sorScene(SOR1, result, last);
    if (first.kind !== 'planes' || end.kind !== 'planes') return;
    expect(first.range).toEqual(end.range);
    for (const point of staircasePath(result, last)) {
      (['x', 'y', 'z'] as const).forEach((axis, i) => {
        expect(point[i]).toBeGreaterThanOrEqual(end.range[axis][0]);
        expect(point[i]).toBeLessThanOrEqual(end.range[axis][1]);
      });
    }
  });

  it('recomputes the path when ω changes', () => {
    const gs = sor(SOR1, { ...options, omega: 1 });
    const a = sorScene(SOR1, gs, 1);
    const b = sorScene(SOR1, result, 1);
    if (a.kind !== 'planes' || b.kind !== 'planes') return;
    expect(field(named(a.traces, STAIRCASE_NAME), 'x')).not.toEqual(
      field(named(b.traces, STAIRCASE_NAME), 'x'),
    );
  });

  it('overlays the Jacobi path up to the same k', () => {
    const j = jacobi(SOR1, options);
    const scene = sorScene(SOR1, result, 3, { jacobi: j });
    if (scene.kind !== 'planes') throw new Error('Debe dibujar planos.');
    const overlay = named(scene.traces, JACOBI_OVERLAY_NAME);
    expect(field(overlay, 'x')).toEqual(j.steps.slice(0, 4).map((s) => s.x[0]));
    expect(scene.traces).toHaveLength(8);
    const plain = sorScene(SOR1, result, 3);
    if (plain.kind !== 'planes') throw new Error('Debe dibujar planos.');
    expect(named(plain.traces, JACOBI_OVERLAY_NAME)).toBeUndefined();
  });
});

describe('sorScene · n = 2 and n > 3', () => {
  it('draws lines and a 2D staircase for n = 2', () => {
    const system = {
      A: [
        [4, 1],
        [1, 3],
      ],
      b: [1, 2],
    };
    const r = sor(system, { ...options, x0: [0, 0], omega: 1 });
    const scene = sorScene(system, r, 2);
    expect(scene.kind).toBe('lines');
    if (scene.kind !== 'lines') return;
    expect(scene.range.z).toBeUndefined();
    expect(field(named(scene.traces, STAIRCASE_NAME), 'x')).toHaveLength(5);
  });

  it('has no picture for n > 3', () => {
    const A = [
      [4, 1, 0, 0],
      [1, 4, 1, 0],
      [0, 1, 4, 1],
      [0, 0, 1, 4],
    ];
    const system = { A, b: [1, 2, 3, 4] };
    const r = sor(system, { ...options, x0: [0, 0, 0, 0], omega: 1 });
    expect(sorScene(system, r, 1)).toEqual({ kind: 'none' });
  });

  it('frames only the first iterations of a divergent path', () => {
    const system = {
      A: [
        [1, 2],
        [3, 1],
      ],
      b: [3, 4],
    };
    const r = sor(system, { ...options, x0: [0, 0], omega: 1, maxIter: 40 });
    const scene = sorScene(system, r, 40);
    if (scene.kind !== 'lines') throw new Error('Debe dibujar rectas.');
    expect(named(scene.traces, 'Solución aproximada')).toBeUndefined();
    expect(scene.range.x[1]).toBeLessThan(1e6);
  });
});

describe('sorErrors', () => {
  it('gives the error per k, null at k = 0', () => {
    const errors = sorErrors(result);
    expect(errors[0]).toBeNull();
    expect(errors).toHaveLength(result.steps.length);
    expect(errors.at(-1)).toBeLessThanOrEqual(1e-6);
  });
});

describe('comparisonTraces (HU-22)', () => {
  it('draws 3 curves and the tolerance, naming the iterations', () => {
    const runs = compareIterative(SOR1, { ...options, omega: 1.25 });
    const traces = comparisonTraces(runs, 1e-6);
    expect(traces).toHaveLength(4);
    expect(traces.map((trace) => field(trace, 'name'))).toEqual([
      `Jacobi: ${runs[0].iterations} it.`,
      `Gauss-Seidel: ${runs[1].iterations} it.`,
      `SOR (ω = 1.25): ${runs[2].iterations} it.`,
      'Tolerancia (1e-6)',
    ]);
    runs.forEach((run, i) => {
      expect(field(traces[i], 'x')).toHaveLength(run.iterations);
    });
  });
});
