import type { Config, Data, Layout } from 'plotly.js-dist-min';
import Plotly from 'plotly.js-dist-min';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePlotTheme } from '@/components/plot/plotTheme';
import type { AxisRange, PlotRange } from '@/visualization/common';
import { legendLayout } from '@/visualization/legend';

export interface Plot3DProps {
  traces: Data[];
  /** With z it is a 3D scene; without it, a 2D plot. */
  range: PlotRange;
  /** Short description for screen readers. */
  description: string;
  height?: number;
}

type View = '3D' | 'XY' | 'XZ' | 'YZ';

/**
 * Camera for each quick view. All use perspective: switching to an
 * orthographic projection with relayout leaves the scene blank.
 */
const CAMERAS: Record<View, object> = {
  '3D': {
    eye: { x: 1.6, y: -1.6, z: 1.1 },
    up: { x: 0, y: 0, z: 1 },
    center: { x: 0, y: 0, z: 0 },
    projection: { type: 'perspective' },
  },
  XY: {
    eye: { x: 0, y: 0, z: 2.4 },
    up: { x: 0, y: 1, z: 0 },
    center: { x: 0, y: 0, z: 0 },
    projection: { type: 'perspective' },
  },
  XZ: {
    eye: { x: 0, y: -2.4, z: 0 },
    up: { x: 0, y: 0, z: 1 },
    center: { x: 0, y: 0, z: 0 },
    projection: { type: 'perspective' },
  },
  YZ: {
    eye: { x: 2.4, y: 0, z: 0 },
    up: { x: 0, y: 0, z: 1 },
    center: { x: 0, y: 0, z: 0 },
    projection: { type: 'perspective' },
  },
};

const CONFIG: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  modeBarButtonsToRemove: ['resetCameraLastSave3d', 'hoverClosest3d'],
};

const viewButton = (active: boolean) =>
  `px-3 py-1 font-medium text-sm ${active ? 'bg-accent-soft text-accent' : 'bg-surface hover:bg-accent-soft/50'}`;

/** Plotly scene for planes, surfaces and trajectories. Loaded lazily by Plot3D. */
export default function Plot3DView({
  traces,
  range,
  description,
  height = 460,
}: Plot3DProps) {
  const container = useRef<HTMLDivElement>(null);
  const theme = usePlotTheme();
  const is3D = range.z !== undefined;
  const [view, setView] = useState<View>('3D');

  const layout = useMemo((): Partial<Layout> => {
    const axis = (title: string, axisRange: AxisRange) => ({
      title: { text: title },
      range: axisRange,
      autorange: false,
      color: theme.ink,
      gridcolor: theme.grid,
      zerolinecolor: theme.muted,
      backgroundcolor: theme.surface,
      showbackground: true,
    });
    const base: Partial<Layout> = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: theme.surface,
      font: { family: theme.font, color: theme.ink },
      margin: { l: 0, r: 0, t: 8, b: 0 },
      // Starts below the toolbar strip, so the toolbar never covers it.
      legend: legendLayout(height),
      // Keep the user's camera and zoom when the traces change (e.g. stepping).
      uirevision: 'keep',
    };
    if (is3D && range.z) {
      return {
        ...base,
        scene: {
          xaxis: axis('x', range.x),
          yaxis: axis('y', range.y),
          zaxis: axis('z', range.z),
          aspectmode: 'cube',
          camera: CAMERAS['3D'],
        },
      } as Partial<Layout>;
    }
    return {
      ...base,
      margin: { l: 48, r: 16, t: 8, b: 40 },
      xaxis: axis('x', range.x),
      yaxis: axis('y', range.y),
    } as Partial<Layout>;
  }, [theme, is3D, range, height]);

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

  const showView = (next: View) => {
    const element = container.current;
    if (!element) return;
    setView(next);
    void Plotly.relayout(element, { 'scene.camera': CAMERAS[next] } as never);
  };

  const resetView = () => {
    const element = container.current;
    if (!element) return;
    setView('3D');
    const update = is3D
      ? {
          'scene.camera': CAMERAS['3D'],
          'scene.xaxis.range': range.x,
          'scene.yaxis.range': range.y,
          'scene.zaxis.range': range.z,
        }
      : { 'xaxis.range': range.x, 'yaxis.range': range.y };
    void Plotly.relayout(element, update as never);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {is3D ? (
          <fieldset className="flex items-center gap-2">
            <legend className="float-left mr-1 text-muted text-sm">
              Vista
            </legend>
            <div className="inline-flex overflow-hidden rounded-md border border-grid">
              {(Object.keys(CAMERAS) as View[]).map((name, i) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={view === name}
                  onClick={() => showView(name)}
                  className={`${i > 0 ? 'border-grid border-l' : ''} ${viewButton(view === name)}`}
                >
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={resetView}
          className="rounded-md border border-grid bg-surface px-3 py-1 font-medium text-sm hover:border-accent"
        >
          Restablecer vista
        </button>
      </div>
      <div
        ref={container}
        role="img"
        aria-label={description}
        className="mt-2 w-full border border-grid bg-surface"
        style={{ height }}
      />
      <p className="mt-1 text-muted text-xs">
        Arrastra para rotar, usa la rueda o dos dedos para hacer zoom y toca un
        elemento de la leyenda para ocultarlo o mostrarlo.
      </p>
    </div>
  );
}
