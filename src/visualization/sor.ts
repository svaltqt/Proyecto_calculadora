import type { Data } from 'plotly.js-dist-min';
import { formatCompact } from '@/core/format';
import type { MethodRun } from '@/core/math/compareIterative';
import type { JacobiResult } from '@/core/math/jacobi';
import type { SorResult } from '@/core/math/sor';
import type { LinearSystem, Vector } from '@/core/types';
import { plottableErrors } from '@/visualization/convergence';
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

/** Iterations shown before a divergent path leaves the picture. */
const DIVERGENT_POINTS = 6;
const STAIRCASE_COLOR = SERIES_COLORS[4];
const JACOBI_COLOR = SERIES_COLORS[5];

export const STAIRCASE_NAME = 'Trayectoria en escalera';
export const JACOBI_OVERLAY_NAME = 'Jacobi (misma entrada)';

/** Colors of the comparison of HU-22: Jacobi, Gauss-Seidel, SOR. */
export const COMPARISON_COLORS = {
  jacobi: SERIES_COLORS[5],
  'gauss-seidel': SERIES_COLORS[0],
  sor: SERIES_COLORS[4],
} as const;

export type SorScene =
  | { kind: 'planes'; traces: Data[]; range: Required<PlotRange> }
  | { kind: 'lines'; traces: Data[]; range: PlotRange }
  | { kind: 'none' };

/** Error per k for the convergence chart (HU-11); null for k = 0. */
export function sorErrors(result: SorResult): (number | null)[] {
  return result.steps.map((step) => step.error);
}

/**
 * HU-21: x⁽⁰⁾ followed by every substep of iterations 1…k. Each segment
 * moves a single coordinate, so the path is a staircase that reaches x⁽ᵏ⁾.
 */
export function staircasePath(result: SorResult, step: number): Vector[] {
  const k = clampStep(step, result.steps.length - 1);
  return [
    result.steps[0].x,
    ...result.steps.slice(1, k + 1).flatMap((s) => s.substeps),
  ];
}

/** The Jacobi path x⁽⁰⁾ → … up to iteration k (or its last one). */
function jacobiPath(result: JacobiResult, step: number): Vector[] {
  const k = clampStep(step, result.steps.length - 1);
  return result.steps.slice(0, k + 1).map((s) => s.x);
}

/**
 * Axis ranges: every substep and, with the overlay, every Jacobi iterate.
 * A divergent path only frames its first iterations. They do not depend on
 * the step, so the picture stays still while the path grows.
 */
function sceneRange(sor: SorResult, jacobi?: JacobiResult): PlotRange {
  const frame = (converged: boolean, count: number) =>
    converged ? count - 1 : Math.min(count - 1, DIVERGENT_POINTS);
  const points = staircasePath(sor, frame(sor.converged, sor.steps.length));
  if (jacobi) {
    points.push(
      ...jacobiPath(jacobi, frame(jacobi.converged, jacobi.steps.length)),
    );
  }
  return equalSpans(autoRange(points, 0.3));
}

/**
 * HU-21. n = 3: the planes of the system and the staircase path up to x⁽ᵏ⁾,
 * one segment per coordinate, with arrows and x⁽ᵏ⁾ highlighted. n = 2: the
 * same with lines. With `jacobi`, its path up to iteration k is drawn too.
 * n > 3 cannot be drawn.
 */
export function sorScene(
  { A, b }: LinearSystem,
  result: SorResult,
  step: number,
  { jacobi }: { jacobi?: JacobiResult } = {},
): SorScene {
  const n = A.length;
  if (n > 3) return { kind: 'none' };

  const k = clampStep(step, result.steps.length - 1);
  const path = staircasePath(result, k);
  const range = sceneRange(result, jacobi);
  const span = range.x[1] - range.x[0];
  const staircase = [
    ...trajectoryTrace(path, path.length - 1, {
      name: STAIRCASE_NAME,
      color: STAIRCASE_COLOR,
      currentName: `Paso k = ${k}`,
    }),
    ...arrowHeadsTrace(path, { color: STAIRCASE_COLOR, size: span * 0.05 }),
  ];
  const overlay = jacobi ? [jacobiTrace(jacobiPath(jacobi, k))] : [];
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
        ...overlay,
        ...staircase,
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
      ...overlay,
      ...staircase,
    ],
  };
}

/** The Jacobi path as a dotted line, so it reads apart from the staircase. */
function jacobiTrace(points: Vector[]): Data {
  const is3D = points[0].length >= 3;
  const column = (i: number) => points.map((point) => point[i]);
  return {
    type: is3D ? 'scatter3d' : 'scatter',
    mode: 'lines+markers',
    name: JACOBI_OVERLAY_NAME,
    x: column(0),
    y: column(1),
    ...(is3D ? { z: column(2) } : {}),
    line: { color: JACOBI_COLOR, width: is3D ? 4 : 2, dash: 'dot' },
    marker: { color: JACOBI_COLOR, size: is3D ? 3 : 6 },
  } as Data;
}

/**
 * HU-22: one error curve per method on a log axis and the tolerance as a
 * dashed line. Each curve's name says how many iterations it took.
 */
export function comparisonTraces(
  runs: MethodRun[],
  tolerance: number,
  toleranceColor = '#7a8699',
): Data[] {
  const lastK = Math.max(1, ...runs.map((run) => run.errors.length - 1));
  const dashes = {
    jacobi: 'dot',
    'gauss-seidel': 'solid',
    sor: 'dash',
  } as const;
  return [
    ...runs.map((run): Data => {
      const { k, error } = plottableErrors(run.errors);
      const color = COMPARISON_COLORS[run.method];
      const outcome = run.converged ? `${run.iterations} it.` : 'no convergió';
      return {
        type: 'scatter',
        mode: 'lines+markers',
        name: `${run.label}: ${outcome}`,
        x: k,
        y: error,
        line: { color, width: 2, dash: dashes[run.method] },
        marker: { color, size: 5 },
        hovertemplate: `${run.label}<br>k = %{x}<br>error = %{y:.3e}<extra></extra>`,
      };
    }),
    {
      type: 'scatter',
      mode: 'lines',
      name: `Tolerancia (${formatCompact(tolerance)})`,
      x: [0, lastK],
      y: [tolerance, tolerance],
      line: { color: toleranceColor, width: 1.5, dash: 'dash' },
      hoverinfo: 'skip',
    },
  ];
}
