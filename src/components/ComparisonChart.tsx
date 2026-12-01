import { lazy, Suspense } from 'react';
import { PlotFallback } from '@/components/Plot3D';
import { formatCompact } from '@/core/format';
import type { MethodRun } from '@/core/math/compareIterative';

// Shares the Plotly chunk with Plot3D; fetched on first render.
const ComparisonView = lazy(() => import('@/components/plot/ComparisonView'));

interface ComparisonChartProps {
  runs: MethodRun[];
  tolerance: number;
}

/**
 * HU-22: the convergence of several methods in one chart, and a summary
 * table with the iterations of each one.
 */
export function ComparisonChart({ runs, tolerance }: ComparisonChartProps) {
  const converged = runs.filter((run) => run.converged);
  const fewest = Math.min(...converged.map((run) => run.iterations));
  const fastest = converged.filter((run) => run.iterations === fewest);

  return (
    <div className="grid gap-6">
      <div>
        <h3 className="font-semibold">Convergencia de los tres métodos</h3>
        <p role="status" className="mt-1 text-muted text-sm">
          {fastest.length === 0
            ? 'Ninguno de los tres métodos convergió con esta entrada.'
            : `Con el mismo sistema, x⁽⁰⁾ y tolerancia, ${fastest.map((run) => run.label).join(' y ')} ${fastest.length === 1 ? 'converge' : 'convergen'} en menos iteraciones (${fewest}).`}
        </p>
        <div className="mt-2">
          <Suspense fallback={<PlotFallback height={300} />}>
            <ComparisonView runs={runs} tolerance={tolerance} />
          </Suspense>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full max-w-2xl border-collapse text-left">
          <caption className="mb-2 text-left font-semibold">
            Resumen de iteraciones
          </caption>
          <thead>
            <tr className="border-grid border-b text-muted text-sm">
              <th scope="col" className="py-2 pr-4 font-medium">
                Método
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                Iteraciones
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                ¿Convergió?
              </th>
              <th scope="col" className="py-2 font-medium">
                Último error
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {runs.map((run) => {
              const lastError = run.errors.at(-1);
              const isFastest = fastest.includes(run);
              return (
                <tr
                  key={run.method}
                  className={`border-grid border-b ${isFastest ? 'bg-ok-soft' : ''}`}
                >
                  <th scope="row" className="py-2 pr-4 font-medium">
                    {run.label}
                  </th>
                  <td className="py-2 pr-4 font-mono">{run.iterations}</td>
                  <td
                    className={`py-2 pr-4 ${run.converged ? 'text-ok' : 'text-bad'}`}
                  >
                    {run.converged ? '✓ Sí' : '✕ No'}
                  </td>
                  <td className="py-2 font-mono">
                    {lastError === null || lastError === undefined
                      ? '—'
                      : formatCompact(lastError)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
