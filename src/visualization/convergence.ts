import type { Data } from 'plotly.js-dist-min';
import { formatCompact } from '@/core/format';
import { SERIES_COLORS, SOLUTION_COLOR } from '@/visualization/common';

/**
 * True when the error grows in each of the last `window` iterations, or the
 * last error is not a finite number (the iterates blew up).
 */
export function isDiverging(errors: (number | null)[], window = 3): boolean {
  const known = errors.filter((error): error is number => error !== null);
  const last = known.at(-1);
  if (last !== undefined && !Number.isFinite(last)) return true;
  if (known.length < window + 1) return false;
  const tail = known.slice(-(window + 1));
  return tail.every((error, i) => i === 0 || error > tail[i - 1]);
}

/** Points (k, error) a log axis can show: finite and positive. */
export function plottableErrors(errors: (number | null)[]): {
  k: number[];
  error: number[];
} {
  const k: number[] = [];
  const error: number[] = [];
  errors.forEach((value, i) => {
    if (value !== null && Number.isFinite(value) && value > 0) {
      k.push(i);
      error.push(value);
    }
  });
  return { k, error };
}

/**
 * Range of the log y axis in powers of ten (Plotly's unit for log axes),
 * containing every error and the tolerance with half a decade of room.
 */
export function logRange(
  errors: (number | null)[],
  tolerance: number,
): [number, number] {
  const values = [...plottableErrors(errors).error, tolerance].filter(
    (v) => v > 0,
  );
  const logs = values.map(Math.log10);
  return [
    Math.floor(Math.min(...logs) - 0.5),
    Math.ceil(Math.max(...logs) + 0.5),
  ];
}

interface ConvergenceOptions {
  diverging?: boolean;
  toleranceColor?: string;
}

/** Error vs k, the tolerance as a dashed line and the current step marked. */
export function convergenceTraces(
  errors: (number | null)[],
  tolerance: number,
  current: number,
  { diverging = false, toleranceColor = '#7a8699' }: ConvergenceOptions = {},
): Data[] {
  const { k, error } = plottableErrors(errors);
  const color = diverging ? SOLUTION_COLOR : SERIES_COLORS[0];
  const lastK = Math.max(errors.length - 1, 1);
  const traces: Data[] = [
    {
      type: 'scatter',
      mode: 'lines+markers',
      name: 'Error',
      x: k,
      y: error,
      line: { color, width: 2 },
      marker: { color, size: 6 },
      hovertemplate: 'k = %{x}<br>error = %{y:.3e}<extra></extra>',
    },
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
  const index = k.indexOf(current);
  if (index !== -1) {
    traces.push({
      type: 'scatter',
      mode: 'markers',
      name: `Paso k = ${current}`,
      x: [current],
      y: [error[index]],
      marker: { color, size: 13, line: { color: '#ffffff', width: 2 } },
      hoverinfo: 'skip',
    });
  }
  return traces;
}
