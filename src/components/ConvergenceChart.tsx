import { lazy, Suspense } from 'react';
import { PlotFallback } from '@/components/Plot3D';
import { isDiverging } from '@/visualization/convergence';

// Shares the Plotly chunk with Plot3D; fetched on first render.
const ConvergenceView = lazy(() => import('@/components/plot/ConvergenceView'));

interface ConvergenceChartProps {
  /** Error per k; null for k = 0. */
  errors: (number | null)[];
  tolerance: number;
  step: number;
  onStepChange?: (step: number) => void;
}

/** How fast the error falls, on a log scale, with a warning when it grows. */
export function ConvergenceChart({
  errors,
  tolerance,
  step,
  onStepChange,
}: ConvergenceChartProps) {
  const diverging = isDiverging(errors);
  return (
    <div>
      <h3 className="font-semibold">Convergencia</h3>
      <p
        role="status"
        className={`mt-1 min-h-6 text-sm ${diverging ? 'font-medium text-bad' : 'text-muted'}`}
      >
        {diverging
          ? '⚠ El error crece en las últimas iteraciones: el método parece diverger.'
          : 'El error de cada iteración; el método se detiene al bajar de la tolerancia.'}
      </p>
      <div className="mt-2">
        <Suspense fallback={<PlotFallback height={260} />}>
          <ConvergenceView
            errors={errors}
            tolerance={tolerance}
            step={step}
            diverging={diverging}
            onStepChange={onStepChange}
          />
        </Suspense>
      </div>
    </div>
  );
}
