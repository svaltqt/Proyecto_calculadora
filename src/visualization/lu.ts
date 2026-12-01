import type { Data } from 'plotly.js-dist-min';
import type { LuSolution, LuStep } from '@/core/math/lu';
import type { LinearSystem, Matrix, MethodResult, Vector } from '@/core/types';
import { clampStep } from '@/visualization/player';
import {
  autoRange,
  equalSpans,
  lineTrace2D,
  type PlotRange,
  planeTrace,
  pointTrace,
  SERIES_COLORS,
} from './common';

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const rowName = (i: number) =>
  `f${String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)])}`;

/**
 * The system at slider position `step`: 0 is the original Ax = b, k is the
 * system after operation k. Every one of them has the same solution.
 */
export function systemAtStep(
  { A, b }: LinearSystem,
  result: MethodResult<LuSolution, LuStep>,
  step: number,
): { matrix: Matrix; rhs: Vector; changedRow: number | null } {
  const k = clampStep(step, result.steps.length);
  if (k === 0) return { matrix: A, rhs: b, changedRow: null };
  const { matrix, rhs, targetRow } = result.steps[k - 1];
  return { matrix, rhs, changedRow: targetRow };
}

export interface HeatCell {
  value: number;
  /** |value| / max |entry| of the matrix, in [0, 1]. */
  intensity: number;
}

/** Cells of a heat map: the color strength follows |value|. */
export function heatmapCells(M: Matrix): HeatCell[][] {
  const max = Math.max(0, ...M.flat().map(Math.abs));
  return M.map((row) =>
    row.map((value) => ({
      value,
      intensity: max === 0 ? 0 : Math.abs(value) / max,
    })),
  );
}

export type LuScene =
  | { kind: 'planes'; traces: Data[]; range: Required<PlotRange> }
  | { kind: 'lines'; traces: Data[]; range: PlotRange }
  | { kind: 'heatmap'; L: HeatCell[][]; U: HeatCell[][] };

/**
 * HU-15. n = 3: the planes of the system at this step and the solution.
 * n = 2: the lines. n > 3: heat maps of L and U, since it cannot be drawn.
 * The row that changed in this step is drawn stronger.
 */
export function luScene(
  input: LinearSystem,
  result: MethodResult<LuSolution, LuStep>,
  step: number,
): LuScene {
  const n = input.A.length;
  const { x } = result.solution;
  if (n > 3) {
    return {
      kind: 'heatmap',
      L: heatmapCells(result.solution.L),
      U: heatmapCells(result.solution.U),
    };
  }

  const { matrix, rhs, changedRow } = systemAtStep(input, result, step);
  const origin = x.map(() => 0);
  const range = equalSpans(autoRange([x, origin], 0.35));
  // A row with only zeros is not a plane or a line; it cannot happen once
  // the validator accepted A, but it must not break the plot.
  const rows = matrix
    .map((row, i) => ({ row, d: rhs[i], i }))
    .filter(({ row }) => row.some((value) => value !== 0));

  if (n === 2) {
    return {
      kind: 'lines',
      range,
      traces: [
        ...rows.map(({ row, d, i }) =>
          lineTrace2D(row[0], row[1], d, range, {
            name: rowName(i),
            color: SERIES_COLORS[i],
          }),
        ),
        pointTrace(x),
      ],
    };
  }

  const range3D = range as Required<PlotRange>;
  return {
    kind: 'planes',
    range: range3D,
    traces: [
      ...rows.map(({ row, d, i }) =>
        planeTrace(row[0], row[1], row[2], d, range3D, {
          name:
            i === changedRow
              ? `${rowName(i)} (cambió en este paso)`
              : rowName(i),
          color: SERIES_COLORS[i],
          opacity: i === changedRow ? 0.8 : 0.35,
        }),
      ),
      pointTrace(x),
    ],
  };
}
