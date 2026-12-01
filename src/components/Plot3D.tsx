import { lazy, Suspense } from 'react';
import type { Plot3DProps } from '@/components/plot/Plot3DView';

// Plotly is large: it is fetched only when a Plot3D is first rendered.
const Plot3DView = lazy(() => import('@/components/plot/Plot3DView'));

export function PlotFallback({ height = 460 }: { height?: number }) {
  return (
    <div
      aria-busy="true"
      className="graph-paper flex items-center justify-center border border-grid bg-surface text-muted"
      style={{ height }}
    >
      Cargando el simulador…
    </div>
  );
}

/** 3D scene (or 2D plot without z) for planes, surfaces and trajectories. */
export function Plot3D(props: Plot3DProps) {
  return (
    <Suspense fallback={<PlotFallback height={props.height} />}>
      <Plot3DView {...props} />
    </Suspense>
  );
}
