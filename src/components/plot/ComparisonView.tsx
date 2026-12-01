import type { Config, Layout } from 'plotly.js-dist-min';
import Plotly from 'plotly.js-dist-min';
import { useEffect, useMemo, useRef } from 'react';
import { usePlotTheme } from '@/components/plot/plotTheme';
import type { MethodRun } from '@/core/math/compareIterative';
import { logRange } from '@/visualization/convergence';
import { legendLayout } from '@/visualization/legend';
import { comparisonTraces } from '@/visualization/sor';

export interface ComparisonViewProps {
  runs: MethodRun[];
  tolerance: number;
  height?: number;
}

const CONFIG: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d'],
};

/** The error curves of several methods on a log scale. Loaded lazily. */
export default function ComparisonView({
  runs,
  tolerance,
  height = 300,
}: ComparisonViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const theme = usePlotTheme();

  const traces = useMemo(
    () => comparisonTraces(runs, tolerance, theme.muted),
    [runs, tolerance, theme.muted],
  );

  const layout = useMemo((): Partial<Layout> => {
    const axis = {
      color: theme.ink,
      gridcolor: theme.grid,
      zerolinecolor: theme.grid,
      linecolor: theme.grid,
    };
    const lastK = Math.max(1, ...runs.map((run) => run.errors.length - 1));
    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: theme.surface,
      font: { family: theme.font, color: theme.ink },
      margin: { l: 64, r: 16, t: 8, b: 44 },
      showlegend: true,
      // Starts below the toolbar strip, so the toolbar never covers it.
      legend: legendLayout(height),
      xaxis: {
        ...axis,
        title: { text: 'k' },
        rangemode: 'tozero',
        tick0: 0,
        dtick: Math.max(1, Math.ceil(lastK / 10)),
      },
      yaxis: {
        ...axis,
        title: { text: 'Error (escala log)' },
        type: 'log',
        range: logRange(
          runs.flatMap((run) => run.errors),
          tolerance,
        ),
        exponentformat: 'power',
      },
      hovermode: 'closest',
      uirevision: 'keep',
    } as Partial<Layout>;
  }, [theme, runs, tolerance, height]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    void Plotly.react(element, traces, layout, CONFIG);
  }, [traces, layout]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      void Plotly.Plots.resize(element);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      Plotly.purge(element);
    };
  }, []);

  return (
    <div
      ref={container}
      role="img"
      aria-label="Gráfica del error de Jacobi, Gauss-Seidel y SOR en cada iteración, en escala logarítmica, con la tolerancia como línea punteada."
      className="w-full border border-grid bg-surface"
      style={{ height }}
    />
  );
}
