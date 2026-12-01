import type { Config, Layout, PlotlyHTMLElement } from 'plotly.js-dist-min';
import Plotly from 'plotly.js-dist-min';
import { useEffect, useMemo, useRef } from 'react';
import { usePlotTheme } from '@/components/plot/plotTheme';
import { convergenceTraces, logRange } from '@/visualization/convergence';
import { legendLayout } from '@/visualization/legend';

export interface ConvergenceViewProps {
  errors: (number | null)[];
  tolerance: number;
  step: number;
  diverging: boolean;
  onStepChange?: (step: number) => void;
  height?: number;
}

const CONFIG: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d'],
};

/** Error vs k on a log scale. Loaded lazily by ConvergenceChart. */
export default function ConvergenceView({
  errors,
  tolerance,
  step,
  diverging,
  onStepChange,
  height = 260,
}: ConvergenceViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const theme = usePlotTheme();
  const onStep = useRef(onStepChange);
  onStep.current = onStepChange;

  const traces = useMemo(
    () =>
      convergenceTraces(errors, tolerance, step, {
        diverging,
        toleranceColor: theme.muted,
      }),
    [errors, tolerance, step, diverging, theme.muted],
  );

  const layout = useMemo((): Partial<Layout> => {
    const axis = {
      color: theme.ink,
      gridcolor: theme.grid,
      zerolinecolor: theme.grid,
      linecolor: theme.grid,
    };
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
        // Whole k only, about ten ticks at most.
        tick0: 0,
        dtick: Math.max(1, Math.ceil((errors.length - 1) / 10)),
      },
      yaxis: {
        ...axis,
        title: { text: 'Error (escala log)' },
        type: 'log',
        range: logRange(errors, tolerance),
        exponentformat: 'power',
      },
      hovermode: 'closest',
      uirevision: 'keep',
    } as Partial<Layout>;
  }, [theme, errors, tolerance, height]);

  const listening = useRef(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    void Plotly.react(element, traces, layout, CONFIG).then((plot) => {
      // After the first draw: clicking a point selects that iteration.
      if (listening.current) return;
      listening.current = true;
      (plot as PlotlyHTMLElement).on('plotly_click', (event) => {
        const k = Number(event.points[0]?.x);
        if (Number.isInteger(k)) onStep.current?.(k);
      });
    });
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
      listening.current = false;
    };
  }, []);

  return (
    <div
      ref={container}
      role="img"
      aria-label="Gráfica del error en cada iteración, en escala logarítmica, con la tolerancia como línea punteada."
      className="w-full border border-grid bg-surface"
      style={{ height }}
    />
  );
}
