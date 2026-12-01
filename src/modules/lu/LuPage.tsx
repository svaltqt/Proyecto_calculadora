import { useMemo, useState } from 'react';
import { ExamplePicker } from '@/components/ExamplePicker';
import { MatrixEditor } from '@/components/MatrixEditor';
import { MatrixView } from '@/components/MatrixView';
import { ParamInput } from '@/components/ParamInput';
import { Plot3D } from '@/components/Plot3D';
import { PARAM_FIELDS } from '@/components/paramFields';
import { StepExplainer } from '@/components/StepExplainer';
import { StepPlayer } from '@/components/StepPlayer';
import { Tex } from '@/components/Tex';
import { VerificationBadge } from '@/components/VerificationBadge';
import { latexNumber } from '@/core/latex';
import { luSolve } from '@/core/math/lu';
import { draftFromSystem, readDraft } from '@/core/systemDraft';
import { validateLu } from '@/core/validators/lu';
import { PARAM_DEFAULTS } from '@/core/validators/params';
import { verifyLu } from '@/core/verifiers/lu';
import { findModule } from '@/modules/moduleRegistry';
import { luScene, systemAtStep } from '@/visualization/lu';
import { clampStep } from '@/visualization/player';
import { LU_EXAMPLES } from './examples';
import { explainLuStep } from './explain';
import { HeatmapView } from './HeatmapView';

const DECIMAL_OPTIONS = [4, 6, 8, 10];
type Tab = 'pasos' | 'simulador';

const tabButton = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 font-medium ${active ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`;

const vectorTex = (values: number[]) =>
  `\\begin{pmatrix}${values.map((v) => latexNumber(Number(v.toPrecision(10)))).join(' \\\\ ')}\\end{pmatrix}`;

/** Module of HU-13 to HU-16 and HU-31: LU factorization (Doolittle, no pivoting). */
export default function LuPage() {
  const module = findModule('lu');
  const [cells, setCells] = useState(() =>
    draftFromSystem(LU_EXAMPLES[0].data),
  );
  const [tol, setTol] = useState<number>(PARAM_DEFAULTS.tol);
  const [decimals, setDecimals] = useState(4);
  const [roundAsInClass, setRoundAsInClass] = useState(false);
  const [tab, setTab] = useState<Tab>('pasos');
  const [step, setStep] = useState(0);

  const { system } = readDraft(cells);
  const validation = useMemo(
    () => (system ? validateLu({ ...system, tol }) : null),
    [system, tol],
  );
  const result = useMemo(
    () =>
      system && validation?.ok
        ? luSolve(system, { rounding: { enabled: roundAsInClass, decimals } })
        : null,
    [system, validation, roundAsInClass, decimals],
  );
  const verification = useMemo(
    () => (system && result ? verifyLu(system, result, tol) : null),
    [system, result, tol],
  );

  const lastStep = result?.steps.length ?? 0;
  const k = clampStep(step, lastStep);
  const scene = useMemo(
    () => (system && result ? luScene(system, result, k) : null),
    [system, result, k],
  );

  const changeCells = (next: typeof cells) => {
    setCells(next);
    setStep(0);
  };

  return (
    <div className="max-w-6xl">
      <h1 className="font-bold text-3xl tracking-tight">{module?.name}</h1>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        Factoriza A = LU con Doolittle (unos en la diagonal de L), sin pivoteo,
        y resuelve Ly = b y Ux = y. Usa la notación de clase:{' '}
        <Tex math="f_q \mathrel{+}= \lambda\, f_p" /> y{' '}
        <Tex math="L_{q,p} = -\lambda" />.
      </p>

      <section aria-labelledby="lu-sistema" className="mt-8">
        <h2 id="lu-sistema" className="sr-only">
          Sistema
        </h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <MatrixEditor cells={cells} onCellsChange={changeCells} />
          <ExamplePicker
            examples={LU_EXAMPLES}
            onPick={(data) => changeCells(draftFromSystem(data))}
            title="Ejemplos del curso"
          />
        </div>
      </section>

      <section
        aria-label="Opciones"
        className="mt-8 grid gap-6 border-grid border-y py-5 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]"
      >
        <ParamInput
          id="lu-tol"
          {...PARAM_FIELDS.tol}
          label="Tolerancia de la verificación"
          help="La factorización y la solución se dan por verificadas si ‖LU − A‖∞ y ‖Ax − b‖∞ son menores que este valor."
          value={tol}
          onChange={setTol}
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="lu-decimales" className="font-medium">
              Decimales
            </label>
            <select
              id="lu-decimales"
              value={decimals}
              onChange={(event) => setDecimals(Number(event.target.value))}
              className="rounded-md border border-grid bg-surface px-2 py-1.5"
            >
              {DECIMAL_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <label className="mt-3 flex items-start gap-2">
            <input
              type="checkbox"
              checked={roundAsInClass}
              onChange={(event) => setRoundAsInClass(event.target.checked)}
              className="mt-1 size-4 accent-accent"
            />
            <span>
              <span className="font-medium">Redondear como en clase</span>
              <span className="block text-muted text-sm">
                Redondea cada resultado intermedio a {decimals} decimales, para
                comparar con el cuaderno. Apagado, todo se calcula con precisión
                completa.
              </span>
            </span>
          </label>
        </div>
      </section>

      {validation && !validation.ok && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-bad/40 bg-bad-soft px-4 py-3 text-bad"
        >
          <p className="font-semibold">No se puede factorizar este sistema</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {validation.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      {validation && validation.warnings.length > 0 && (
        <div className="mt-6 rounded-md border border-warn/40 bg-warn-soft px-4 py-3 text-warn">
          <ul className="space-y-1">
            {validation.warnings.map((warning) => (
              <li key={warning}>⚠ {warning}</li>
            ))}
          </ul>
        </div>
      )}
      {!system && (
        <p className="mt-6 text-muted">
          Completa todas las celdas del sistema para ver la factorización.
        </p>
      )}

      {system && result && verification && (
        <>
          <section aria-labelledby="lu-resultado" className="mt-8">
            <h2 id="lu-resultado" className="font-semibold text-xl">
              Resultado
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
              <div className="formula overflow-x-auto">
                <Tex math={`x = ${vectorTex(result.solution.x)}`} display />
              </div>
              <div className="flex flex-col gap-2">
                <VerificationBadge
                  result={verification.factorization}
                  residualLabel="‖LU − A‖∞"
                />
                <VerificationBadge
                  result={verification.solution}
                  residualLabel="‖Ax − b‖∞"
                />
                {roundAsInClass && !verification.overall.ok && (
                  <p className="max-w-[40ch] text-muted text-sm">
                    Con el redondeo a {decimals} decimales cada paso pierde
                    precisión, así que el residuo puede superar la tolerancia.
                    Apaga el redondeo para ver el resultado exacto.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section aria-label="Paso a paso" className="mt-8">
            <div className="border-grid border-y py-4">
              <StepPlayer step={k} lastStep={lastStep} onStepChange={setStep} />
              <p className="mt-2 text-muted text-sm">
                {k === 0
                  ? 'Paso 0: el sistema original.'
                  : `Paso ${k} de ${lastStep}: operación ${k} de la eliminación.`}
              </p>
            </div>
            <div className="mt-6">
              <StepExplainer {...explainLuStep(system, result, k)} />
            </div>

            <div
              role="tablist"
              aria-label="Vista de la factorización"
              className="mt-8 flex border-grid border-b"
            >
              <button
                type="button"
                role="tab"
                id="lu-tab-pasos"
                aria-selected={tab === 'pasos'}
                aria-controls="lu-panel-pasos"
                onClick={() => setTab('pasos')}
                className={tabButton(tab === 'pasos')}
              >
                Pasos
              </button>
              <button
                type="button"
                role="tab"
                id="lu-tab-simulador"
                aria-selected={tab === 'simulador'}
                aria-controls="lu-panel-simulador"
                onClick={() => setTab('simulador')}
                className={tabButton(tab === 'simulador')}
              >
                Simulador
              </button>
            </div>

            {tab === 'pasos' ? (
              <StepsPanel
                system={system}
                result={result}
                k={k}
                decimals={decimals}
                onSelect={setStep}
              />
            ) : (
              <div
                role="tabpanel"
                id="lu-panel-simulador"
                aria-labelledby="lu-tab-simulador"
                className="pt-5"
              >
                {scene?.kind === 'heatmap' ? (
                  <>
                    <p className="max-w-[65ch] text-muted">
                      Con {system.A.length} incógnitas el sistema no se puede
                      dibujar en 3D. En su lugar se muestran L y U como mapas de
                      calor: el color es más intenso cuanto mayor es el valor
                      absoluto.
                    </p>
                    <div className="mt-4 grid gap-8 md:grid-cols-2">
                      <HeatmapView
                        title="L"
                        cells={scene.L}
                        decimals={decimals}
                      />
                      <HeatmapView
                        title="U"
                        cells={scene.U}
                        decimals={decimals}
                      />
                    </div>
                  </>
                ) : (
                  scene && (
                    <>
                      <p className="mb-3 max-w-[65ch] text-muted">
                        {system.A.length === 3
                          ? 'Los planos del sistema en el paso elegido. Con cada operación cambian, pero siguen cortándose en el mismo punto: la solución.'
                          : 'Las rectas del sistema en el paso elegido. Con cada operación cambian, pero siguen cortándose en el mismo punto: la solución.'}
                      </p>
                      <Plot3D
                        traces={scene.traces}
                        range={scene.range}
                        description={`Sistema en el paso ${k}: ${system.A.length === 3 ? 'planos' : 'rectas'} que se cortan en la solución.`}
                      />
                    </>
                  )
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

interface StepsPanelProps {
  system: { A: number[][]; b: number[] };
  result: ReturnType<typeof luSolve>;
  k: number;
  decimals: number;
  onSelect: (step: number) => void;
}

function StepsPanel({
  system,
  result,
  k,
  decimals,
  onSelect,
}: StepsPanelProps) {
  const { matrix, rhs } = systemAtStep(system, result, k);
  const current = k === 0 ? null : result.steps[k - 1];
  const combined = current?.combined ?? system.A;
  // Multipliers already computed at this step: every column before the
  // current pivot, and in the pivot column the rows up to the current one.
  // After the last operation every entry below the diagonal is one.
  const isLast = k === result.steps.length;
  const multipliers: [number, number][] = current
    ? combined.flatMap((row, i) =>
        row
          .map((_, j): [number, number] => [i, j])
          .filter(
            ([, j]) =>
              j < i &&
              (isLast ||
                j < current.pivotRow ||
                (j === current.pivotRow && i <= current.targetRow)),
          ),
      )
    : [];
  const { L, U, y, x, det, forward, backward } = result.solution;
  const diagonal = U.map((row, i) => row[i]);

  return (
    <div
      role="tabpanel"
      id="lu-panel-pasos"
      aria-labelledby="lu-tab-pasos"
      className="space-y-10 pt-5"
    >
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">
            {current ? (
              <>
                Después de <Tex math={current.operation} />
              </>
            ) : (
              'Sistema original [A | b]'
            )}
          </h3>
          <div className="mt-3">
            <MatrixView
              matrix={matrix}
              rhs={rhs}
              decimals={decimals}
              highlight={current?.changed}
              label={`Matriz aumentada en el paso ${k}`}
            />
          </div>
          {current && (
            <p className="mt-2 text-muted text-sm">
              Resaltadas, las celdas que cambiaron.
            </p>
          )}
        </div>
        <div>
          <h3 className="font-semibold">Una sola matriz</h3>
          <div className="mt-3">
            <MatrixView
              matrix={combined}
              decimals={decimals}
              multipliers={multipliers}
              label={`Una sola matriz en el paso ${k}: U arriba y multiplicadores de L abajo`}
            />
          </div>
          <p className="mt-2 text-muted text-sm">
            Como en el cuaderno: U en la diagonal y arriba de ella; debajo, en
            azul cursiva, los multiplicadores L₍q,p₎ = −λ ya calculados.
          </p>
        </div>
      </div>

      <div>
        <h3 className="font-semibold">Operaciones de la eliminación</h3>
        {result.steps.length === 0 ? (
          <p className="mt-2 text-muted">
            A ya es triangular superior: no hace falta ninguna operación.
          </p>
        ) : (
          <ol className="mt-2 divide-y divide-grid border border-grid bg-surface">
            {result.steps.map((step) => (
              <li key={step.index}>
                <button
                  type="button"
                  onClick={() => onSelect(step.index)}
                  aria-current={step.index === k ? 'step' : undefined}
                  className={`flex w-full flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-2 text-left ${step.index === k ? 'bg-accent-soft' : 'hover:bg-accent-soft/50'}`}
                >
                  <span className="w-8 text-muted text-sm">{step.index}.</span>
                  <Tex math={step.operation} />
                  <span className="text-muted text-sm">
                    <Tex
                      math={`L_{${step.targetRow + 1},${step.pivotRow + 1}} = ${latexNumber(Number(step.multiplier.toPrecision(6)))}`}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">L</h3>
          <div className="mt-3">
            <MatrixView matrix={L} decimals={decimals} label="Matriz L" />
          </div>
        </div>
        <div>
          <h3 className="font-semibold">U</h3>
          <div className="mt-3">
            <MatrixView matrix={U} decimals={decimals} label="Matriz U" />
          </div>
        </div>
      </div>
      <div className="formula overflow-x-auto">
        <Tex
          math={`\\det(A) = ${diagonal.map((_, i) => `u_{${i + 1}${i + 1}}`).join('\\,')} = ${diagonal.map((v) => `(${latexNumber(Number(v.toPrecision(6)))})`).join('')} = ${latexNumber(Number(det.toPrecision(10)))}`}
          display
        />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">Sustitución progresiva: Ly = b</h3>
          <ol className="formula mt-2 space-y-1 overflow-x-auto">
            {forward.map((step) => (
              <li key={step.index}>
                <Tex math={step.formula} display />
              </li>
            ))}
          </ol>
          <div className="formula mt-2 overflow-x-auto">
            <Tex math={`y = ${vectorTex(y)}`} display />
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Sustitución regresiva: Ux = y</h3>
          <ol className="formula mt-2 space-y-1 overflow-x-auto">
            {backward.map((step) => (
              <li key={step.index}>
                <Tex math={step.formula} display />
              </li>
            ))}
          </ol>
          <div className="formula mt-2 overflow-x-auto">
            <Tex math={`x = ${vectorTex(x)}`} display />
          </div>
        </div>
      </div>
    </div>
  );
}
