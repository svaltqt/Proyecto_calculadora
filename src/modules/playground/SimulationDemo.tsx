import { useMemo, useState } from 'react';
import { ConvergenceChart } from '@/components/ConvergenceChart';
import { IterationTable } from '@/components/IterationTable';
import { Plot3D } from '@/components/Plot3D';
import { StepExplainer } from '@/components/StepExplainer';
import { StepPlayer } from '@/components/StepPlayer';
import { Tex } from '@/components/Tex';
import { systemLatex } from '@/core/latex';
import type { IterationColumn } from '@/core/types';
import {
  autoRange,
  equalSpans,
  planeTrace,
  pointTrace,
  SERIES_COLORS,
  trajectoryTrace,
} from '@/visualization/common';
import {
  CONVERGING_RATES,
  DEMO_TOLERANCE,
  DIVERGING_RATES,
  LU2,
  LU2_SOLUTION,
  simulatedTrajectory,
  stepExplanation,
  trajectoryRows,
} from './lu2Demo';

type Tab = 'datos' | 'simulador';

const COLUMNS: IterationColumn<'x' | 'y' | 'z'>[] = [
  { key: 'x', label: 'x' },
  { key: 'y', label: 'y' },
  { key: 'z', label: 'z' },
];

const tabButton = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 font-medium ${active ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`;

/** Temporary demo of the simulation engine with example LU-2. */
export function SimulationDemo() {
  const [tab, setTab] = useState<Tab>('datos');
  const [diverge, setDiverge] = useState(false);
  const points = useMemo(
    () => simulatedTrajectory(18, diverge ? DIVERGING_RATES : CONVERGING_RATES),
    [diverge],
  );
  const rows = useMemo(() => trajectoryRows(points), [points]);
  const errors = useMemo(() => rows.map((row) => row.error), [rows]);
  const converged =
    (errors.at(-1) ?? Number.POSITIVE_INFINITY) < DEMO_TOLERANCE;
  const lastStep = points.length - 1;
  // One step shared by the player, the table and the plot.
  const [step, setStep] = useState(0);

  const range = useMemo(
    () =>
      equalSpans(autoRange([...points, LU2_SOLUTION], 0.2)) as Required<
        ReturnType<typeof autoRange>
      >,
    [points],
  );
  const planes = useMemo(
    () =>
      LU2.A.map((row, i) =>
        planeTrace(row[0], row[1], row[2], LU2.b[i], range, {
          name: `Ecuación ${i + 1}`,
          color: SERIES_COLORS[i],
        }),
      ),
    [range],
  );
  const traces = useMemo(
    () => [
      ...planes,
      pointTrace(LU2_SOLUTION),
      ...trajectoryTrace(points, step),
    ],
    [planes, points, step],
  );

  return (
    <div>
      <div
        role="tablist"
        aria-label="Vista del ejemplo"
        className="flex border-grid border-b"
      >
        <button
          type="button"
          role="tab"
          id="tab-datos"
          aria-selected={tab === 'datos'}
          aria-controls="panel-datos"
          onClick={() => setTab('datos')}
          className={tabButton(tab === 'datos')}
        >
          Datos
        </button>
        <button
          type="button"
          role="tab"
          id="tab-simulador"
          aria-selected={tab === 'simulador'}
          aria-controls="panel-simulador"
          onClick={() => setTab('simulador')}
          className={tabButton(tab === 'simulador')}
        >
          Simulador
        </button>
      </div>

      {tab === 'datos' ? (
        <div
          role="tabpanel"
          id="panel-datos"
          aria-labelledby="tab-datos"
          className="pt-4"
        >
          <p className="max-w-[65ch] text-muted">
            Ejemplo LU-2 del curso. Su solución es (4, 2, 1); la trayectoria es
            simulada, solo para probar el motor de gráficas.
          </p>
          <div className="formula mt-3 overflow-x-auto">
            <Tex math={systemLatex(LU2.A, LU2.b, ['x', 'y', 'z'])} display />
          </div>
          <label className="mt-4 flex items-center gap-2">
            <input
              type="checkbox"
              checked={diverge}
              onChange={(event) => {
                setDiverge(event.target.checked);
                setStep(0);
              }}
              className="size-4 accent-accent"
            />
            Simular una trayectoria que diverge
          </label>
        </div>
      ) : (
        // Mounted only when open, so Plotly loads on demand.
        <div
          role="tabpanel"
          id="panel-simulador"
          aria-labelledby="tab-simulador"
          className="pt-4"
        >
          <Plot3D
            traces={traces}
            range={range}
            description="Los tres planos del sistema LU-2 se cortan en el punto solución (4, 2, 1); la trayectoria simulada llega a ese punto."
          />
          <div className="mt-6">
            <ConvergenceChart
              errors={errors}
              tolerance={DEMO_TOLERANCE}
              step={step}
              onStepChange={setStep}
            />
          </div>
        </div>
      )}

      <div className="mt-6 border-grid border-y py-4">
        <StepPlayer step={step} lastStep={lastStep} onStepChange={setStep} />
      </div>

      <div className="mt-6">
        <StepExplainer {...stepExplanation(points, step, DEMO_TOLERANCE)} />
      </div>

      <div className="mt-6">
        <IterationTable
          rows={rows}
          columns={COLUMNS}
          converged={converged}
          caption="Iteraciones (simuladas)"
          errorLabel="‖Δx‖∞"
          selectedK={step}
          onSelect={setStep}
        />
      </div>
    </div>
  );
}
