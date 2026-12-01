import type { Data } from 'plotly.js-dist-min';
import type { NewtonResult, NewtonSystem } from '@/core/math/newton';
import type { Vector } from '@/core/types';
import { clampStep } from '@/visualization/player';
import {
  type AxisRange,
  arrowHeadsTrace,
  linspace,
  type PlotRange,
  pointTrace,
  SERIES_COLORS,
  surfaceTrace,
  trajectoryTrace,
} from './common';

/** Points shown before a divergent path leaves the picture. */
const DIVERGENT_POINTS = 6;
const F_COLORS = [SERIES_COLORS[0], SERIES_COLORS[1]] as const;
const PATH_COLOR = SERIES_COLORS[4];
const ZERO_PLANE_COLOR = '#8a94a6';
const NAMES = ['f₁', 'f₂'] as const;

export const PATH_NAME = 'Trayectoria (xₖ, yₖ)';
export const NEXT_POINT_NAME = 'Corte de las tangentes: (xₖ₊₁, yₖ₊₁)';
export const surfaceName = (i: number) => `z = ${NAMES[i]}(x, y)`;
export const zeroCurveName = (i: number) => `${NAMES[i]} = 0`;
export const tangentName = (i: number) =>
  `Plano tangente a ${NAMES[i]} y su recta en z = 0`;
export const tangentZeroName = (i: number) => `Tangente a ${NAMES[i]} = 0`;

/** A 2D segment. */
export type Segment = [Vector, Vector];

/** Error per k for the convergence chart (HU-11); null for k = 0. */
export function newtonErrors(result: NewtonResult): (number | null)[] {
  return result.steps.map((step) => step.error);
}

/** The points of the path that are worth framing. */
function framedPath(result: NewtonResult): Vector[] {
  const points = result.steps
    .map((step) => step.x)
    .filter((p) => p.every(Number.isFinite));
  return result.converged ? points : points.slice(0, DIVERGENT_POINTS);
}

/**
 * HU-26: x and y ranges around the trajectory, with room on each side
 * (half the span, at least 1) so the zero curves can be seen crossing.
 * Both axes get the same span, so circles look round from above.
 */
export function newtonRange(result: NewtonResult): PlotRange {
  const points = framedPath(result);
  const axis = (i: number): AxisRange => {
    const values = points.map((p) => p[i]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return [min, max];
  };
  const [x, y] = [axis(0), axis(1)];
  const span = Math.max(x[1] - x[0], y[1] - y[0]);
  // Half-width = the span: the path fills the middle half of each axis.
  const half = Math.max(1, span);
  const around = ([min, max]: AxisRange): AxisRange => {
    const center = (min + max) / 2;
    return [center - half, center + half];
  };
  return { x: around(x), y: around(y) };
}

/** The value at fraction p (0…1) of sorted values. */
function percentile(sorted: number[], p: number): number {
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.round(p * (sorted.length - 1))),
  );
  return sorted[index];
}

/**
 * z range from the values of f₁ and f₂ over the x-y range: the 10th to 90th
 * percentiles, widened to contain 0 and the path heights, so one steep
 * corner (x²y², eˣ) does not flatten the rest of the picture.
 */
export function newtonZRange(
  system: NewtonSystem,
  range: PlotRange,
  path: Vector[] = [],
): AxisRange {
  const values: number[] = [];
  for (const x of linspace(range.x, 21)) {
    for (const y of linspace(range.y, 21)) {
      for (const v of system.evaluateF([x, y])) {
        if (Number.isFinite(v)) values.push(v);
      }
    }
  }
  for (const p of path) {
    for (const v of system.evaluateF(p)) {
      if (Number.isFinite(v)) values.push(v);
    }
  }
  if (values.length === 0) return [-1, 1];
  values.sort((a, b) => a - b);
  const low = Math.min(0, percentile(values, 0.1));
  const high = Math.max(0, percentile(values, 0.9));
  const span = Math.max(high - low, 1e-9);
  return [low - 0.2 * span, high + 0.2 * span];
}

/**
 * Segments of the curve f(x, y) = 0 over the range (marching squares on a
 * resolution × resolution grid, linear interpolation on each edge). Cells
 * with a value that is not finite are skipped, as are sign changes across
 * a pole (where |f| grows instead of passing through 0).
 */
export function zeroContour(
  f: (x: number, y: number) => number,
  range: PlotRange,
  resolution = 60,
): Segment[] {
  const xs = linspace(range.x, resolution);
  const ys = linspace(range.y, resolution);
  const v = ys.map((y) => xs.map((x) => f(x, y)));
  const segments: Segment[] = [];
  for (let j = 0; j + 1 < ys.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const corners: [number, number, number][] = [
        [xs[i], ys[j], v[j][i]],
        [xs[i + 1], ys[j], v[j][i + 1]],
        [xs[i + 1], ys[j + 1], v[j + 1][i + 1]],
        [xs[i], ys[j + 1], v[j + 1][i]],
      ];
      if (!corners.every(([, , value]) => Number.isFinite(value))) continue;
      const crossings: Vector[] = [];
      for (let e = 0; e < 4; e++) {
        const [xa, ya, va] = corners[e];
        const [xb, yb, vb] = corners[(e + 1) % 4];
        if (va > 0 === vb > 0) continue;
        const t = va / (va - vb);
        crossings.push([xa + t * (xb - xa), ya + t * (yb - ya)]);
      }
      // A sign change across a pole (1/x) is a jump, not a crossing: there
      // |f| at the middle of the segment is as large as at the corners.
      const scale = Math.max(...corners.map(([, , value]) => Math.abs(value)));
      const crosses = ([p, q]: Segment) => {
        const value = f((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        return Number.isFinite(value) && Math.abs(value) < 0.5 * scale;
      };
      const pairs: Segment[] = [];
      if (crossings.length >= 2) pairs.push([crossings[0], crossings[1]]);
      if (crossings.length === 4) pairs.push([crossings[2], crossings[3]]);
      segments.push(...pairs.filter(crosses));
    }
  }
  return segments;
}

/**
 * The part of the line a·x + b·y = c inside the range, as its two ends, or
 * null when it misses the range (or a = b = 0).
 */
export function lineInRange(
  a: number,
  b: number,
  c: number,
  range: PlotRange,
): Segment | null {
  const hits: Vector[] = [];
  const inside = (value: number, [min, max]: AxisRange) =>
    value >= min - 1e-12 && value <= max + 1e-12;
  if (b !== 0) {
    for (const x of range.x) {
      const y = (c - a * x) / b;
      if (inside(y, range.y)) hits.push([x, y]);
    }
  }
  if (a !== 0) {
    for (const y of range.y) {
      const x = (c - b * y) / a;
      if (inside(x, range.x)) hits.push([x, y]);
    }
  }
  if (hits.length < 2) return null;
  // The two hits farthest apart (a corner can be counted twice).
  let best: Segment = [hits[0], hits[1]];
  let length = -1;
  for (const p of hits) {
    for (const q of hits) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d > length) {
        length = d;
        best = [p, q];
      }
    }
  }
  return best;
}

/** Segments on z = 0 as one line trace, split by nulls. */
function segmentsOnFloor(
  segments: Segment[],
  { name, color, dash }: { name: string; color: string; dash?: string },
): Data {
  const xs: (number | null)[] = [];
  const ys: (number | null)[] = [];
  const zs: (number | null)[] = [];
  for (const [p, q] of segments) {
    xs.push(p[0], q[0], null);
    ys.push(p[1], q[1], null);
    zs.push(0, 0, null);
  }
  return {
    type: 'scatter3d',
    mode: 'lines',
    name,
    x: xs,
    y: ys,
    z: zs,
    line: { color, width: 6, ...(dash ? { dash } : {}) },
    connectgaps: false,
    hoverinfo: 'name',
  } as Data;
}

export interface NewtonScene {
  traces: Data[];
  range: Required<PlotRange>;
}

/**
 * HU-26: the surfaces z = f₁ and z = f₂ (cut to the z range), the plane
 * z = 0, the zero curves f₁ = 0 and f₂ = 0 on it (their crossings are the
 * solutions), the path (x₀, y₀) → … → (xₖ, yₖ) on z = 0 and, at step k,
 * the tangent planes to both surfaces at (xₖ, yₖ). The tangent planes cut
 * z = 0 in two lines that cross at (xₖ₊₁, yₖ₊₁). `range` replaces the
 * automatic x-y range (the z range follows it).
 */
export function newtonScene(
  system: NewtonSystem,
  result: NewtonResult,
  step: number,
  { range: override }: { range?: PlotRange } = {},
): NewtonScene {
  const k = clampStep(step, result.steps.length - 1);
  const xy = override ?? newtonRange(result);
  const path = result.steps
    .slice(0, k + 1)
    .map((s) => s.x)
    .filter((p) => p.every(Number.isFinite));
  const z = newtonZRange(system, xy, framedPath(result));
  const range: Required<PlotRange> = { x: xy.x, y: xy.y, z };
  const clip = (value: number) =>
    value >= z[0] && value <= z[1] ? value : Number.NaN;

  const traces: Data[] = [];
  for (const i of [0, 1]) {
    traces.push(
      surfaceTrace((x, y) => clip(system.evaluateF([x, y])[i]), xy, 60, {
        name: surfaceName(i),
        color: F_COLORS[i],
        opacity: 0.45,
      }),
    );
  }
  traces.push(
    surfaceTrace(() => 0, xy, 2, {
      name: 'Plano z = 0',
      color: ZERO_PLANE_COLOR,
      opacity: 0.18,
    }),
  );
  for (const i of [0, 1]) {
    traces.push(
      segmentsOnFloor(
        zeroContour((x, y) => system.evaluateF([x, y])[i], xy),
        { name: zeroCurveName(i), color: F_COLORS[i] },
      ),
    );
  }

  const current = result.steps[k];
  if (current.update) {
    const [xk, yk] = current.x;
    current.F.forEach((Fi, i) => {
      const [a, b] = current.J[i];
      // T(x, y) = Fᵢ + a(x − xₖ) + b(y − yₖ)
      const tangent = (x: number, y: number) =>
        Fi + a * (x - xk) + b * (y - yk);
      // One legend entry toggles the plane and its line on z = 0.
      const legendgroup = `tangente-${i}`;
      traces.push({
        ...surfaceTrace((x, y) => clip(tangent(x, y)), xy, 2, {
          name: tangentName(i),
          color: F_COLORS[i],
          opacity: 0.3,
        }),
        legendgroup,
      } as Data);
      const line = lineInRange(a, b, a * xk + b * yk - Fi, xy);
      if (line) {
        traces.push({
          ...segmentsOnFloor([line], {
            name: tangentZeroName(i),
            color: F_COLORS[i],
            dash: 'dash',
          }),
          legendgroup,
          showlegend: false,
        } as Data);
      }
      traces.push({
        type: 'scatter3d',
        mode: 'lines+markers',
        name: `${NAMES[i]}(xₖ, yₖ) sobre la superficie`,
        x: [xk, xk],
        y: [yk, yk],
        z: [0, clip(Fi)],
        line: { color: F_COLORS[i], width: 3, dash: 'dot' },
        marker: { color: F_COLORS[i], size: [0, 5] },
        showlegend: false,
        hoverinfo: 'skip',
      } as Data);
    });
    traces.push(
      pointTrace([...current.update.next, 0], {
        name: NEXT_POINT_NAME,
        color: PATH_COLOR,
      }),
    );
  }

  const floorPath = path.map(([x, y]) => [x, y, 0]);
  // The current point shares the legend entry of the path.
  const [pathTrace, currentTrace] = trajectoryTrace(
    floorPath,
    floorPath.length - 1,
    { name: PATH_NAME, color: PATH_COLOR, currentName: `Paso k = ${k}` },
  );
  traces.push(
    { ...pathTrace, legendgroup: 'trayectoria' } as Data,
    {
      ...currentTrace,
      legendgroup: 'trayectoria',
      showlegend: false,
    } as Data,
    ...arrowHeadsTrace(floorPath, {
      color: PATH_COLOR,
      size: (xy.x[1] - xy.x[0]) * 0.04,
    }),
  );
  if (result.converged) {
    traces.push(
      pointTrace([...result.solution.x, 0], { name: 'Solución aproximada' }),
    );
  }
  return { traces, range };
}
