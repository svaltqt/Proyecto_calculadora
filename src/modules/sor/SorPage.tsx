import { useMemo, useState } from 'react';
import { ComparisonChart } from '@/components/ComparisonChart';
import { ConvergenceChart } from '@/components/ConvergenceChart';
import { ExamplePicker } from '@/components/ExamplePicker';
import { InitialVectorInput } from '@/components/InitialVectorInput';
import { IterationTable } from '@/components/IterationTable';
import { MatrixEditor } from '@/components/MatrixEditor';
import { ParamInput } from '@/components/ParamInput';
import { Plot3D } from '@/components/Plot3D';
import { PARAM_FIELDS } from '@/components/paramFields';
import { StepExplainer } from '@/components/StepExplainer';
import { StepPlayer } from '@/components/StepPlayer';
import { Tex } from '@/components/Tex';
import { ToleranceInput } from '@/components/ToleranceInput';
import { VerificationBadge } from '@/components/VerificationBadge';
import { compareIterative } from '@/core/math/compareIterative';
import { jacobi, jacobiColumns, jacobiRows } from '@/core/math/jacobi';
import { applyRowOrder, findDominantOrder } from '@/core/math/reorder';
import { sor } from '@/core/math/sor';
import {
  readInitialVector,
  resizeInitialVector,
} from '@/core/parsers/numericExpression';
import { draftFromSystem, readDraft } from '@/core/systemDraft';
import type { LinearSystem } from '@/core/types';
import {
  RELAXATION_LABELS,
  relaxationKind,
  sorMethodName,
  validateSor,
} from '@/core/validators/sor';
import { variableNames } from '@/core/variables';
import { sorEpsilon, verifySor } from '@/core/verifiers/sor';
import { texNumber, vectorTex } from '@/modules/jacobi/explain';
import { clampStep } from '@/visualization/player';
import { sorErrors, sorScene } from '@/visualization/sor';
import {
  initialSorSettings,
  SOR_DEFAULT_OMEGA,
  SOR_EXAMPLES,
  type SorExample,
} from './examples';
import { explainSorStep } from './explain';

type Tab = 'tabla' | 'simulador' | 'comparar';

const TABS: { id: Tab; label: string }[] = [
  { id: 'tabla', label: 'Tabla' },
  { id: 'simulador', label: 'Simulador' },
  { id: 'comparar', label: 'Comparar métodos' },
];

const tabButton = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 font-medium ${active ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`;

const SOR_FORMULA =
  'x_i^{(k)} = (1-\\omega)\\, x_i^{(k-1)} + \\frac{\\omega}{a_{ii}}\\Big(b_i - \\sum_{j<i} a_{ij}\\, x_j^{(k)} - \\sum_{j>i} a_{ij}\\, x_j^{(k-1)}\\Big)';
const GS_FORMULA =
  'x_i^{(k)} = \\frac{1}{a_{ii}}\\Big(b_i - \\sum_{j<i} a_{ij}\\, x_j^{(k)} - \\sum_{j>i} a_{ij}\\, x_j^{(k-1)}\\Big)';

/** Slider limits: ω stays strictly inside (0, 2). */
const OMEGA_SLIDER = { min: 0.05, max: 1.95, step: 0.05 } as const;

const INDICATOR_STYLES = {
  under: 'border-accent/40 bg-accent-soft text-accent',
  'gauss-seidel': 'border-ok/40 bg-ok-soft text-ok',
  over: 'border-warn/40 bg-warn-soft text-warn',
} as const;

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (k: number) =>
  String(k).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);

/** GS-4 with ω = 1.25 (HU-05). */
const DEFAULT_EXAMPLE = initialSorSettings();

/** Module of HU-20 to HU-23 (with HU-05, HU-30 and HU-31): Gauss-Seidel/SOR. */
export default function SorPage() {
  const [cells, setCells] = useState(() =>
    draftFromSystem(DEFAULT_EXAMPLE.system),
  );
  const [x0Texts, setX0Texts] = useState<string[]>(DEFAULT_EXAMPLE.x0);
  const [omega, setOmega] = useState(DEFAULT_EXAMPLE.omega);
  const [tol, setTol] = useState(DEFAULT_EXAMPLE.tol);
  const [tolDecimals, setTolDecimals] = useState<number | undefined>();
  // A new key remounts the tolerance input with the example's tolerance.
  const [presetKey, setPresetKey] = useState(0);
  const [maxIter, setMaxIter] = useState(100);
  const [omegaValid, setOmegaValid] = useState(true);
  const [tolValid, setTolValid] = useState(true);
  const [maxIterValid, setMaxIterValid] = useState(true);
  const [decimals, setDecimals] = useState(4);
  const [roundAsInClass, setRoundAsInClass] = useState(false);
  const [showJacobi, setShowJacobi] = useState(false);
  const [tab, setTab] = useState<Tab>('tabla');
  const [step, setStep] = useState(0);
  const [reorderNotice, setReorderNotice] = useState('');

  const n = cells.length;
  const names = useMemo(() => variableNames(n), [n]);
  const x0Draft = resizeInitialVector(x0Texts, n);
  // Keyed by the text so that x⁽⁰⁾ keeps its identity between renders.
  const x0Key = JSON.stringify(x0Draft);
  const x0 = useMemo(
    () => readInitialVector(JSON.parse(x0Key) as string[]).values,
    [x0Key],
  );
  const system = useMemo(() => readDraft(cells).system, [cells]);
  const paramsValid = omegaValid && tolValid && maxIterValid;
  const method = sorMethodName(omega);
  const kind = relaxationKind(omega);
  const rounding = useMemo(
    () => ({ enabled: roundAsInClass, decimals }),
    [roundAsInClass, decimals],
  );

  const validation = useMemo(
    () =>
      system && x0 ? validateSor({ ...system, x0, tol, maxIter, omega }) : null,
    [system, x0, tol, maxIter, omega],
  );
  const search = useMemo(
    () => (system ? findDominantOrder(system.A) : null),
    [system],
  );
  const canRun = Boolean(system && x0 && validation?.ok && paramsValid);
  // Recomputed on every move of the ω slider (HU-21).
  const result = useMemo(
    () =>
      canRun && system && x0
        ? sor(system, { x0, tol, maxIter, omega, rounding })
        : null,
    [canRun, system, x0, tol, maxIter, omega, rounding],
  );
  const jacobiResult = useMemo(
    () =>
      canRun && system && x0 && showJacobi
        ? jacobi(system, { x0, tol, maxIter, rounding })
        : undefined,
    [canRun, system, x0, tol, maxIter, rounding, showJacobi],
  );
  const runs = useMemo(
    () =>
      canRun && system && x0 && tab === 'comparar'
        ? compareIterative(system, { x0, tol, maxIter, omega, rounding })
        : null,
    [canRun, system, x0, tol, maxIter, omega, rounding, tab],
  );
  const epsilon = system ? sorEpsilon(system.A, tol) : tol;
  const verification = useMemo(
    () => (system && result ? verifySor(system, result, epsilon) : null),
    [system, result, epsilon],
  );

  const lastStep = result ? result.steps.length - 1 : 0;
  const k = clampStep(step, lastStep);
  const scene = useMemo(
    () =>
      system && result
        ? sorScene(system, result, k, { jacobi: jacobiResult })
        : null,
    [system, result, k, jacobiResult],
  );
  const rows = useMemo(
    () => (result ? jacobiRows(result.steps, names) : []),
    [result, names],
  );

  const changeCells = (next: typeof cells) => {
    setCells(next);
    setStep(0);
    setReorderNotice('');
  };

  const loadExample = (data: SorExample) => {
    changeCells(draftFromSystem(data.system));
    setX0Texts(data.x0);
    setOmega(data.omega);
    setOmegaValid(true);
    setTol(data.tol);
    setTolValid(true);
    setTolDecimals(data.decimals);
    setPresetKey((key) => key + 1);
    if (data.decimals !== undefined) setDecimals(data.decimals);
  };

  const reorder = (current: LinearSystem, order: number[]) => {
    changeCells(draftFromSystem(applyRowOrder(current, order)));
    setReorderNotice('Filas reordenadas: A y b cambiaron de orden juntos.');
  };

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="font-bold text-3xl tracking-tight">{method}</h1>
        {omega !== 1 && (
          <span
            className={`rounded-full border px-3 py-0.5 font-medium text-sm ${INDICATOR_STYLES[kind]}`}
          >
            {RELAXATION_LABELS[kind]} · ω = {omega}
          </span>
        )}
      </div>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        Como Jacobi, pero cada componente usa enseguida los valores nuevos de
        esta iteración. Con ω ≠ 1, SOR mezcla el valor anterior con el de
        Gauss-Seidel. Se detiene cuando{' '}
        <Tex math="\max_i \big|x_i^{(k)} - x_i^{(k-1)}\big| \le \text{tol}" />.
      </p>
      <div className="formula mt-4 overflow-x-auto">
        <Tex math={omega === 1 ? GS_FORMULA : SOR_FORMULA} display />
      </div>

      <section aria-labelledby="sor-sistema" className="mt-8">
        <h2 id="sor-sistema" className="sr-only">
          Sistema
        </h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <MatrixEditor cells={cells} onCellsChange={changeCells} />
          <ExamplePicker
            examples={SOR_EXAMPLES}
            onPick={loadExample}
            title="Ejemplos del curso"
          />
        </div>
      </section>

      {system && search?.status === 'found' && (
        <section
          aria-label="Reordenar filas"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-warn/40 bg-warn-soft px-4 py-3"
        >
          <p className="max-w-[60ch] text-warn">
            <span className="font-semibold">
              Con otro orden de filas A es diagonal dominante.
            </span>{' '}
            {search.reordering.explanation}
          </p>
          <button
            type="button"
            onClick={() => reorder(system, search.reordering.order)}
            className="rounded-md border border-warn bg-surface px-3 py-1.5 font-medium text-warn hover:bg-warn-soft"
          >
            Reordenar filas
          </button>
        </section>
      )}
      <p aria-live="polite" className="mt-2 min-h-5 text-ok text-sm">
        {reorderNotice}
      </p>

      <section
        aria-labelledby="sor-omega"
        className="mt-4 grid gap-4 border-grid border-t py-5 md:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="sor-omega-slider"
              id="sor-omega"
              className="font-medium"
            >
              Factor de relajación ω
            </label>
            <span
              role="status"
              className={`rounded-full border px-3 py-0.5 font-medium text-sm ${INDICATOR_STYLES[kind]}`}
            >
              {RELAXATION_LABELS[kind]}
            </span>
          </div>
          <input
            id="sor-omega-slider"
            type="range"
            min={OMEGA_SLIDER.min}
            max={OMEGA_SLIDER.max}
            step={OMEGA_SLIDER.step}
            value={omega}
            onChange={(event) => {
              setOmega(Math.round(Number(event.target.value) * 100) / 100);
              setOmegaValid(true);
            }}
            list="sor-omega-marks"
            aria-valuetext={`ω = ${omega}: ${RELAXATION_LABELS[kind]}`}
            className="mt-3 w-full max-w-xl accent-accent"
          />
          <datalist id="sor-omega-marks">
            <option value="0.5" label="0.5" />
            <option value="1" label="1" />
            <option value="1.5" label="1.5" />
          </datalist>
          <div className="flex w-full max-w-xl justify-between text-muted text-sm">
            <span>0 · subrelajación</span>
            <span>1 · Gauss-Seidel</span>
            <span>sobrerrelajación · 2</span>
          </div>
          {omega !== 1 && (
            <button
              type="button"
              onClick={() => {
                setOmega(1);
                setOmegaValid(true);
              }}
              className="mt-2 text-accent text-sm underline"
            >
              Volver a Gauss-Seidel (ω = 1)
            </button>
          )}
        </div>
        <ParamInput
          id="sor-omega-valor"
          {...PARAM_FIELDS.omega}
          label="Valor exacto de ω"
          defaultValue={SOR_DEFAULT_OMEGA}
          value={omega}
          onChange={setOmega}
          onValidityChange={setOmegaValid}
        />
      </section>

      <section
        aria-label="Parámetros"
        className="grid gap-6 border-grid border-y py-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_minmax(0,1fr)]"
      >
        <InitialVectorInput
          id="sor-x0"
          names={names}
          texts={x0Draft}
          onChange={setX0Texts}
        />
        <ToleranceInput
          key={presetKey}
          id="sor-tol"
          value={tol}
          onChange={setTol}
          onValidityChange={setTolValid}
          initialDecimals={tolDecimals}
        />
        <div className="space-y-4">
          <ParamInput
            id="sor-maxiter"
            {...PARAM_FIELDS.maxIter}
            value={maxIter}
            onChange={setMaxIter}
            onValidityChange={setMaxIterValid}
          />
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={roundAsInClass}
              onChange={(event) => setRoundAsInClass(event.target.checked)}
              className="mt-1 size-4 accent-accent"
            />
            <span>
              <span className="font-medium">Redondear como en clase</span>
              <span className="block text-muted text-sm">
                Redondea cada resultado intermedio a {decimals} decimales, los
                mismos de la tabla. Apagado, todo se calcula con precisión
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
          <p className="font-semibold">No se puede iterar con este sistema</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {validation.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      {validation?.ok && validation.warnings.length > 0 && (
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
          Completa todas las celdas del sistema para iterar.
        </p>
      )}
      {system && !x0 && (
        <p className="mt-6 text-muted">
          Corrige el punto inicial x⁽⁰⁾ para iterar.
        </p>
      )}

      {system && result && verification && (
        <>
          <section aria-labelledby="sor-resultado" className="mt-8">
            <h2 id="sor-resultado" className="font-semibold text-xl">
              Resultado
            </h2>
            {!result.converged && (
              <p
                role="alert"
                className="mt-3 rounded-md border border-bad/40 bg-bad-soft px-4 py-3 font-semibold text-bad"
              >
                ✕ {result.warnings[0]}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
              <div className="formula overflow-x-auto">
                <Tex
                  math={`x^{(${result.iterations})} = ${vectorTex(result.solution.x)}`}
                  display
                />
              </div>
              <div className="flex flex-col gap-2">
                <VerificationBadge
                  result={verification}
                  residualLabel="‖Ax − b‖∞"
                />
                <p className="max-w-[45ch] text-muted text-sm">
                  ε = max|aᵢᵢ|·tol, la misma de Jacobi. {method} usó{' '}
                  {result.iterations}{' '}
                  {result.iterations === 1 ? 'iteración' : 'iteraciones'}.
                </p>
                {roundAsInClass && !verification.ok && result.converged && (
                  <p className="max-w-[45ch] text-muted text-sm">
                    Con el redondeo a {decimals} decimales cada paso pierde
                    precisión, así que el residuo puede superar ε. Apaga el
                    redondeo para ver el resultado exacto.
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
                  ? 'Iteración 0: el punto inicial.'
                  : `Iteración ${k} de ${lastStep}.`}
              </p>
            </div>
            <div className="mt-6">
              <StepExplainer {...explainSorStep(system, result, k, tol)} />
            </div>

            <div
              role="tablist"
              aria-label="Vista de las iteraciones"
              className="mt-8 flex flex-wrap border-grid border-b"
            >
              {TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`sor-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`sor-panel-${id}`}
                  onClick={() => setTab(id)}
                  className={tabButton(tab === id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'tabla' && (
              <div
                role="tabpanel"
                id="sor-panel-tabla"
                aria-labelledby="sor-tab-tabla"
                className="pt-5"
              >
                <IterationTable
                  rows={rows}
                  columns={jacobiColumns(names)}
                  converged={result.converged}
                  caption={`Iteraciones de ${method}${omega === 1 ? '' : ` (ω = ${omega})`}`}
                  errorLabel="‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞"
                  selectedK={k}
                  onSelect={setStep}
                  fileName={omega === 1 ? 'gauss-seidel' : 'sor'}
                  decimals={decimals}
                  onDecimalsChange={setDecimals}
                />
              </div>
            )}
            {tab === 'simulador' && (
              <div
                role="tabpanel"
                id="sor-panel-simulador"
                aria-labelledby="sor-tab-simulador"
                className="grid gap-8 pt-5"
              >
                {scene && scene.kind !== 'none' ? (
                  <div>
                    <p className="mb-3 max-w-[65ch] text-muted">
                      {n === 3 ? 'Los planos' : 'Las rectas'} del sistema y la
                      trayectoria en escalera hasta x⁽{superscript(k)}⁾: cada
                      tramo cambia una sola coordenada. Mueve ω para ver cómo
                      cambia; con ω &gt; 1 cada tramo se pasa del valor de
                      Gauss-Seidel.
                    </p>
                    <label className="mb-3 flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showJacobi}
                        onChange={(event) =>
                          setShowJacobi(event.target.checked)
                        }
                        className="size-4 accent-accent"
                      />
                      <span>
                        Superponer la trayectoria de Jacobi con la misma entrada
                        {jacobiResult &&
                          ` (${jacobiResult.converged ? `${jacobiResult.iterations} iteraciones` : 'no converge'})`}
                      </span>
                    </label>
                    <Plot3D
                      traces={scene.traces}
                      range={scene.range}
                      description={`Trayectoria en escalera de ${method} hasta la iteración ${k}, en el punto (${result.steps[k].x.map(texNumber).join(', ')}).`}
                    />
                  </div>
                ) : (
                  <p className="max-w-[65ch] text-muted">
                    Con {n} incógnitas el sistema no se puede dibujar en 3D. La
                    gráfica de convergencia sí muestra cómo cambia el error.
                  </p>
                )}
                <ConvergenceChart
                  errors={sorErrors(result)}
                  tolerance={tol}
                  step={k}
                  onStepChange={setStep}
                />
              </div>
            )}
            {tab === 'comparar' && runs && (
              <div
                role="tabpanel"
                id="sor-panel-comparar"
                aria-labelledby="sor-tab-comparar"
                className="pt-5"
              >
                <p className="mb-4 max-w-[65ch] text-muted">
                  Jacobi, Gauss-Seidel (ω = 1) y SOR con el mismo sistema, x⁽⁰⁾,
                  tolerancia e iteraciones máximas.
                  {omega === 1 &&
                    ' Como ω = 1 repetiría Gauss-Seidel, SOR se compara con ω = 1.25; mueve ω para probar otro valor.'}
                </p>
                <ComparisonChart runs={runs} tolerance={tol} />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
