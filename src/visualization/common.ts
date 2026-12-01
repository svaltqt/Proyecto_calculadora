import type { Data } from 'plotly.js-dist-min';

/** [min, max] of one axis. */
export type AxisRange = [number, number];

/** Ranges of the x, y (and z) axes. */
export interface PlotRange {
  x: AxisRange;
  y: AxisRange;
  z?: AxisRange;
}

/**
 * Series colors: mid-tone hues that read on both the light (graph paper) and
 * dark (blueprint) backgrounds. The legend names every trace, so color is
 * never the only cue.
 */
export const SERIES_COLORS = [
  '#3d6fd6',
  '#d9822b',
  '#2e9e6b',
  '#9a5cd6',
  '#c2477a',
  '#4a9bb5',
];
export const SOLUTION_COLOR = '#d63a3a';

const AXES = ['x', 'y', 'z'] as const;

/** n evenly spaced values from min to max (both included). */
export function linspace([min, max]: AxisRange, n: number): number[] {
  if (n < 2) return [min];
  return Array.from({ length: n }, (_, i) => min + ((max - min) * i) / (n - 1));
}

interface TraceOptions {
  name?: string;
  color?: string;
  opacity?: number;
}

/**
 * The plane ax + by + cz = d over the range, as a surface. It is solved for
 * the variable with the largest |coefficient|, so a plane with c ≈ 0
 * (almost vertical) is still drawn instead of blowing up.
 */
export function planeTrace(
  a: number,
  b: number,
  c: number,
  d: number,
  range: Required<PlotRange>,
  {
    name,
    color = SERIES_COLORS[0],
    opacity = 0.55,
    resolution = 12,
  }: TraceOptions & {
    resolution?: number;
  } = {},
): Data {
  const coefficients = [a, b, c];
  const solved = coefficients.reduce(
    (best, value, i) =>
      Math.abs(value) > Math.abs(coefficients[best]) ? i : best,
    0,
  );
  if (coefficients[solved] === 0) {
    throw new Error(
      'Los coeficientes a, b y c son 0: la ecuación no define un plano.',
    );
  }
  // The two free axes, in x, y, z order.
  const [u, v] = [0, 1, 2].filter((i) => i !== solved);
  const us = linspace(range[AXES[u]], resolution);
  const vs = linspace(range[AXES[v]], resolution);

  const grid: number[][][] = [[], [], []];
  for (const vValue of vs) {
    const row: number[][] = [[], [], []];
    for (const uValue of us) {
      const point = [0, 0, 0];
      point[u] = uValue;
      point[v] = vValue;
      point[solved] =
        (d - coefficients[u] * uValue - coefficients[v] * vValue) /
        coefficients[solved];
      for (let k = 0; k < 3; k++) row[k].push(point[k]);
    }
    for (let k = 0; k < 3; k++) grid[k].push(row[k]);
  }

  return {
    type: 'surface',
    name,
    x: grid[0],
    y: grid[1],
    z: grid[2],
    // One flat color per plane.
    surfacecolor: grid[2].map((row) => row.map(() => 0)),
    colorscale: [
      [0, color],
      [1, color],
    ],
    cmin: 0,
    cmax: 1,
    showscale: false,
    opacity,
    showlegend: true,
    hoverinfo: 'name',
  } as Data;
}

/** The line ax + by = d for n = 2, solved for the variable with the largest |coefficient|. */
export function lineTrace2D(
  a: number,
  b: number,
  d: number,
  range: PlotRange,
  { name, color = SERIES_COLORS[0] }: TraceOptions = {},
): Data {
  if (a === 0 && b === 0) {
    throw new Error(
      'Los coeficientes a y b son 0: la ecuación no define una recta.',
    );
  }
  let x: number[];
  let y: number[];
  if (Math.abs(b) >= Math.abs(a)) {
    x = [...range.x];
    y = x.map((value) => (d - a * value) / b);
  } else {
    y = [...range.y];
    x = y.map((value) => (d - b * value) / a);
  }
  return {
    type: 'scatter',
    mode: 'lines',
    name,
    x,
    y,
    line: { color, width: 2.5 },
  };
}

/**
 * z = f(x, y) on a resolution × resolution grid. Points where f is not a
 * finite number (ln of a negative, a division by zero) are left as gaps.
 */
export function surfaceTrace(
  f: (x: number, y: number) => number,
  range: PlotRange,
  resolution = 40,
  { name, color = SERIES_COLORS[0], opacity = 0.6 }: TraceOptions = {},
): Data {
  const xs = linspace(range.x, resolution);
  const ys = linspace(range.y, resolution);
  const z = ys.map((y) =>
    xs.map((x) => {
      let value: number;
      try {
        value = f(x, y);
      } catch {
        return null;
      }
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    }),
  );
  return {
    type: 'surface',
    name,
    x: xs,
    y: ys,
    z,
    surfacecolor: z.map((row) =>
      row.map((value) => (value === null ? null : 0)),
    ),
    colorscale: [
      [0, color],
      [1, color],
    ],
    cmin: 0,
    cmax: 1,
    showscale: false,
    opacity,
    showlegend: true,
  } as Data;
}

/**
 * The path x⁽⁰⁾ → x⁽¹⁾ → … as joined points, plus the current point drawn
 * larger. Works for 2D and 3D points. `current` is clamped to the path.
 * The current point is named "Paso k = <index>" unless `currentName` is
 * given (a staircase path has several points per k).
 */
export function trajectoryTrace(
  points: number[][],
  current: number,
  {
    name = 'Trayectoria',
    color = SERIES_COLORS[1],
    currentName,
  }: Omit<TraceOptions, 'opacity'> & { currentName?: string } = {},
): Data[] {
  if (points.length === 0) return [];
  const is3D = (points[0]?.length ?? 0) >= 3;
  const index = Math.min(Math.max(Math.round(current), 0), points.length - 1);
  const column = (k: number) => points.map((point) => point[k]);
  const at = points[index];

  const path = {
    type: is3D ? 'scatter3d' : 'scatter',
    mode: 'lines+markers',
    name,
    x: column(0),
    y: column(1),
    ...(is3D ? { z: column(2) } : {}),
    line: { color, width: is3D ? 5 : 2 },
    marker: { color, size: is3D ? 3 : 6 },
  };
  const marker = {
    type: is3D ? 'scatter3d' : 'scatter',
    mode: 'markers',
    name: currentName ?? `Paso k = ${index}`,
    x: [at[0]],
    y: [at[1]],
    ...(is3D ? { z: [at[2]] } : {}),
    marker: {
      color,
      size: is3D ? 8 : 14,
      line: { color: '#ffffff', width: 2 },
    },
  };
  return [path as Data, marker as Data];
}

/**
 * Arrow heads on each segment of a path x⁽⁰⁾ → x⁽¹⁾ → …, pointing to the
 * newer point. In 3D each head is two short barbs at the tip (`size` in
 * axis units, smaller on short steps), as lines so they render everywhere;
 * in 2D, arrow markers turned toward the previous point. Zero-length
 * segments get no arrow. Returns [] when there is no segment.
 */
export function arrowHeadsTrace(
  points: number[][],
  {
    color = SERIES_COLORS[1],
    size = 0.3,
  }: { color?: string; size?: number } = {},
): Data[] {
  if (points.length < 2) return [];
  const is3D = (points[0]?.length ?? 0) >= 3;
  if (!is3D) {
    return [
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Dirección',
        x: points.map((point) => point[0]),
        y: points.map((point) => point[1]),
        marker: {
          color,
          symbol: 'arrow',
          angleref: 'previous',
          size: points.map((_, i) => (i === 0 ? 0 : 13)),
        },
        showlegend: false,
        hoverinfo: 'skip',
      } as Data,
    ];
  }
  // Each head is two barbs from the tip, drawn as lines split by nulls.
  const coords: (number | null)[][] = [[], [], []];
  for (let k = 1; k < points.length; k++) {
    const tip = points[k];
    const d = tip.map((value, i) => value - points[k - 1][i]);
    const length = Math.hypot(...d);
    if (!(length > 0) || !Number.isFinite(length)) continue;
    const unit = d.map((value) => value / length);
    // A short step gets a smaller head, so it never covers the segment.
    const head = Math.min(size, 0.4 * length);
    const side = perpendicular(unit);
    for (const sign of [1, -1]) {
      const barb = tip.map(
        (value, i) => value - head * unit[i] + sign * 0.5 * head * side[i],
      );
      for (let i = 0; i < 3; i++) coords[i].push(barb[i], tip[i], null);
    }
  }
  if (coords[0].length === 0) return [];
  return [
    {
      type: 'scatter3d',
      mode: 'lines',
      name: 'Dirección',
      x: coords[0],
      y: coords[1],
      z: coords[2],
      line: { color, width: 5 },
      showlegend: false,
      hoverinfo: 'skip',
    } as Data,
  ];
}

/** A unit vector perpendicular to the unit vector u (3D). */
function perpendicular(u: number[]): number[] {
  // Cross u with the axis it is least aligned with.
  const axis = [0, 1, 2].reduce((best, i) =>
    Math.abs(u[i]) < Math.abs(u[best]) ? i : best,
  );
  const e = [0, 0, 0];
  e[axis] = 1;
  const c = [
    u[1] * e[2] - u[2] * e[1],
    u[2] * e[0] - u[0] * e[2],
    u[0] * e[1] - u[1] * e[0],
  ];
  const norm = Math.hypot(...c);
  return c.map((value) => value / norm);
}

/** A labeled point, e.g. the solution. */
export function pointTrace(
  point: number[],
  { name = 'Solución', color = SOLUTION_COLOR }: TraceOptions = {},
): Data {
  const is3D = point.length >= 3;
  return {
    type: is3D ? 'scatter3d' : 'scatter',
    mode: 'markers',
    name,
    x: [point[0]],
    y: [point[1]],
    ...(is3D ? { z: [point[2]] } : {}),
    marker: { color, size: is3D ? 7 : 12, symbol: 'diamond' },
  } as Data;
}

/**
 * Widens every axis to the longest span, keeping each center. With the
 * scene drawn as a cube this keeps true proportions: a short z range would
 * otherwise be stretched and make the planes look almost vertical.
 */
export function equalSpans(range: PlotRange): PlotRange {
  const axes = (['x', 'y', 'z'] as const).filter((axis) => range[axis]);
  const span = Math.max(
    ...axes.map((axis) => {
      const [min, max] = range[axis] as AxisRange;
      return max - min;
    }),
  );
  const widen = ([min, max]: AxisRange): AxisRange => {
    const center = (min + max) / 2;
    return [center - span / 2, center + span / 2];
  };
  return {
    x: widen(range.x),
    y: widen(range.y),
    ...(range.z ? { z: widen(range.z) } : {}),
  };
}

/**
 * Axis ranges that contain every point (solution and trajectory), padded by
 * `margin` × span on each side. A flat axis gets a span of 2 around the value.
 * Non-finite coordinates are ignored.
 */
export function autoRange(points: number[][], margin = 0.15): PlotRange {
  const dimensions = Math.max(2, ...points.map((point) => point.length));
  const ranges = Array.from(
    { length: Math.min(dimensions, 3) },
    (_, k): AxisRange => {
      const values = points
        .map((point) => point[k])
        .filter((value) => Number.isFinite(value));
      if (values.length === 0) return [-1, 1];
      const min = Math.min(...values);
      const max = Math.max(...values);
      const span = max - min;
      if (span === 0) return [min - 1, max + 1];
      return [min - margin * span, max + margin * span];
    },
  );
  return ranges.length === 3
    ? { x: ranges[0], y: ranges[1], z: ranges[2] }
    : { x: ranges[0], y: ranges[1] };
}
