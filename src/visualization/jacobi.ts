import type { Data } from 'plotly.js-dist-min';
import type { JacobiResult } from '@/core/math/jacobi';
import type { LinearSystem } from '@/core/types';
import { clampStep } from '@/visualization/player';
import {
  arrowHeadsTrace,
  autoRange,
  equalSpans,
  lineTrace2D,
  type PlotRange,
  planeTrace,
  pointTrace,
  SERIES_COLORS,
  trajectoryTrace,
} from './common';

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const rowName = (i: number) =>
  `f${String(i + 1).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)])}`;

/** Iterates shown before a divergent path leaves the picture. */
const DIVERGENT_POINTS = 6;
const TRAJECTORY_COLOR = SERIES_COLORS[4];

export type JacobiScene =
  | { kind: 'planes'; traces: Data[]; range: Required<PlotRange> }
  | { kind: 'lines'; traces: Data[]; range: PlotRange }
  | { kind: 'none' };

/** Error per k for the convergence chart (HU-11); null for k = 0. */
export function jacobiErrors(result: JacobiResult): (number | null)[] {
  return result.steps.map((step) => step.error);
}

/**
 * Axis ranges. They do not depend on the step, so the picture stays still
 * while the path grows. A divergent path only frames its first iterates.
 */
function sceneRange(result: JacobiResult): PlotRange {
  const iterates = result.steps.map((step) => step.x);
  const framed = result.converged
    ? iterates
    : iterates.slice(0, DIVERGENT_POINTS);
  return equalSpans(autoRange(framed, 0.3));
}

/**
 * HU-18. n = 3: the planes of the system and the path x⁽⁰⁾ → … → x⁽ᵏ⁾ with
 * arrows, the current point highlighted. n = 2: the same with lines.
 * n > 3 cannot be drawn. When the method converged, the last iterate is
 * marked as the solution.
 */
export function jacobiScene(
  { A, b }: LinearSystem,
  result: JacobiResult,
  step: number,
): JacobiScene {
  const n = A.length;
  if (n > 3) return { kind: 'none' };

  const k = clampStep(step, result.steps.length - 1);
  const path = result.steps.slice(0, k + 1).map((s) => s.x);
  const range = sceneRange(result);
  const span = range.x[1] - range.x[0];
  const trajectory = [
    ...trajectoryTrace(path, k, {
      name: 'Trayectoria x⁽ᵏ⁾',
      color: TRAJECTORY_COLOR,
    }),
    ...arrowHeadsTrace(path, { color: TRAJECTORY_COLOR, size: span * 0.06 }),
  ];
  const solution = result.converged
    ? [pointTrace(result.solution.x, { name: 'Solución aproximada' })]
    : [];
  const rows = A.map((row, i) => ({ row, d: b[i], i })).filter(({ row }) =>
    row.some((value) => value !== 0),
  );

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
        ...solution,
        ...trajectory,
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
          name: rowName(i),
          color: SERIES_COLORS[i],
          opacity: 0.3,
        }),
      ),
      ...solution,
      ...trajectory,
    ],
  };
}
