import { describe, expect, it } from 'vitest';
import { luSolve } from '@/core/math/lu';
import { residual } from '@/core/math/matrix';
import { heatmapCells, luScene, systemAtStep } from '@/visualization/lu';

type Loose = Record<string, unknown>;
const field = (trace: unknown, key: string) => (trace as Loose)[key];

const LU2 = {
  A: [
    [2, -3, 1],
    [-4, 9, 2],
    [6, -12, -2],
  ],
  b: [3, 4, -2],
};
const result = luSolve(LU2);

describe('systemAtStep', () => {
  it('is the original system at step 0 and the transformed one after', () => {
    expect(systemAtStep(LU2, result, 0)).toEqual({
      matrix: LU2.A,
      rhs: LU2.b,
      changedRow: null,
    });
    const last = systemAtStep(LU2, result, result.steps.length);
    expect(last.matrix).toEqual([
      [2, -3, 1],
      [0, 3, 4],
      [0, 0, -1],
    ]);
    expect(last.changedRow).toBe(2);
  });

  it('keeps the solution at every step', () => {
    for (let k = 0; k <= result.steps.length; k++) {
      const { matrix, rhs } = systemAtStep(LU2, result, k);
      expect(residual(matrix, [4, 2, 1], rhs)).toBeLessThan(1e-12);
    }
  });

  it('clamps the step to the available ones', () => {
    expect(systemAtStep(LU2, result, 99).matrix).toEqual(
      result.steps.at(-1)?.matrix,
    );
    expect(systemAtStep(LU2, result, -3).matrix).toEqual(LU2.A);
  });
});

describe('luScene', () => {
  it('draws 3 planes and the solution for n = 3', () => {
    const scene = luScene(LU2, result, 0);
    expect(scene.kind).toBe('planes');
    if (scene.kind !== 'planes') return;
    expect(scene.traces).toHaveLength(4);
    expect(
      scene.traces.slice(0, 3).map((trace) => field(trace, 'type')),
    ).toEqual(['surface', 'surface', 'surface']);
    expect(field(scene.traces[3], 'x')).toEqual([4]);
    const { x, y, z } = scene.range;
    expect(4).toBeGreaterThanOrEqual(x[0]);
    expect(4).toBeLessThanOrEqual(x[1]);
    expect(2).toBeGreaterThanOrEqual(y[0]);
    expect(1).toBeLessThanOrEqual(z[1]);
  });

  it('highlights the plane of the row that changed', () => {
    const scene = luScene(LU2, result, 1);
    if (scene.kind !== 'planes') throw new Error('expected planes');
    expect(scene.traces.map((trace) => field(trace, 'name'))).toEqual([
      'f₁',
      'f₂ (cambió en este paso)',
      'f₃',
      'Solución',
    ]);
    expect(field(scene.traces[1], 'opacity')).toBeGreaterThan(
      field(scene.traces[0], 'opacity') as number,
    );
  });

  it('draws 2 lines and the solution for n = 2', () => {
    const system = {
      A: [
        [2, 1],
        [1, 3],
      ],
      b: [5, 10],
    };
    const scene = luScene(system, luSolve(system), 1);
    expect(scene.kind).toBe('lines');
    if (scene.kind !== 'lines') return;
    expect(scene.traces.map((trace) => field(trace, 'type'))).toEqual([
      'scatter',
      'scatter',
      'scatter',
    ]);
    // The point of the solution (1, 3) lies on both lines.
    expect(field(scene.traces[2], 'x')).toEqual([1]);
    expect(field(scene.traces[2], 'y')).toEqual([3]);
  });

  it('gives heat maps of L and U for n > 3', () => {
    const system = {
      A: [
        [4, -1, 0, 0],
        [-1, 4, -1, 0],
        [0, -1, 4, -1],
        [0, 0, -1, 4],
      ],
      b: [3, 2, 2, 3],
    };
    const scene = luScene(system, luSolve(system), 0);
    expect(scene.kind).toBe('heatmap');
    if (scene.kind !== 'heatmap') return;
    expect(scene.L).toHaveLength(4);
    expect(scene.U.every((row) => row.length === 4)).toBe(true);
    expect(Math.max(...scene.U.flat().map((cell) => cell.intensity))).toBe(1);
  });
});

describe('heatmapCells', () => {
  it('scales |value| to [0, 1]', () => {
    expect(
      heatmapCells([
        [2, -4],
        [0, 1],
      ]),
    ).toEqual([
      [
        { value: 2, intensity: 0.5 },
        { value: -4, intensity: 1 },
      ],
      [
        { value: 0, intensity: 0 },
        { value: 1, intensity: 0.25 },
      ],
    ]);
    expect(heatmapCells([[0]])).toEqual([[{ value: 0, intensity: 0 }]]);
  });
});
