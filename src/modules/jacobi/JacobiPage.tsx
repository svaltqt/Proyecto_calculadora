import { useMemo, useState } from 'react';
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
import { jacobi, jacobiColumns, jacobiRows } from '@/core/math/jacobi';
import { applyRowOrder, findDominantOrder } from '@/core/math/reorder';
import {
  readInitialVector,
  resizeInitialVector,
} from '@/core/parsers/numericExpression';
import { draftFromSystem, readDraft } from '@/core/systemDraft';
import type { LinearSystem } from '@/core/types';
import { validateJacobi } from '@/core/validators/jacobi';
import { PARAM_DEFAULTS } from '@/core/validators/params';
import { variableNames } from '@/core/variables';
import { jacobiEpsilon, verifyJacobi } from '@/core/verifiers/jacobi';
import { findModule } from '@/modules/moduleRegistry';
import { jacobiErrors, jacobiScene } from '@/visualization/jacobi';
import { clampStep } from '@/visualization/player';
import { JACOBI_EXAMPLES } from './examples';
import { explainJacobiStep, matrixTex, texNumber, vectorTex } from './explain';

type Tab = 'tabla' | 'simulador';

const tabButton = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 font-medium ${active ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`;

const COMPONENT_FORMULA =
  'x_i^{(k+1)} = \\frac{1}{a_{ii}}\\Big(b_i - \\sum_{j \\ne i} a_{ij}\\, x_j^{(k)}\\Big)';
const COURSE_FORMULA = 'D\\, X^{(k+1)} = (D - A)\\, X^{(k)} + B';

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (k: number) =>
  String(k).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);

/** Module of HU-17 to HU-19 and HU-30 (with HU-05 and HU-31): Jacobi. */
export default function JacobiPage() {
  const module = findModule('jacobi');
  const [cells, setCells] = useState(() =>
    draftFromSystem(JACOBI_EXAMPLES[1].data),
  );
  const [x0Texts, setX0Texts] = useState<string[]>(['0', '0', '0']);
  const [tol, setTol] = useState<number>(PARAM_DEFAULTS.tol);
  const [maxIter, setMaxIter] = useState<number>(PARAM_DEFAULTS.maxIter);
  const [tolValid, setTolValid] = useState(true);
  const [maxIterValid, setMaxIterValid] = useState(true);
  const [decimals, setDecimals] = useState(4);
  const [roundAsInClass, setRoundAsInClass] = useState(false);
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
  const paramsValid = tolValid && maxIterValid;

  const validation = useMemo(
    () =>
      system && x0 ? validateJacobi({ ...system, x0, tol, maxIter }) : null,
    [system, x0, tol, maxIter],
  );
  const search = useMemo(
    () => (system ? findDominantOrder(system.A) : null),
    [system],
  );
  const result = useMemo(
    () =>
      system && x0 && validation?.ok && paramsValid
        ? jacobi(system, {
            x0,
            tol,
            maxIter,
            rounding: { enabled: roundAsInClass, decimals },
          })
        : null,
    [
      system,
      x0,
      validation,
      paramsValid,
      tol,
      maxIter,
      roundAsInClass,
      decimals,
    ],
  );
  const epsilon = system ? jacobiEpsilon(system.A, tol) : tol;
  const verification = useMemo(
    () => (system && result ? verifyJacobi(system, result, epsilon) : null),
    [system, result, epsilon],
  );

  const lastStep = result ? result.steps.length - 1 : 0;
  const k = clampStep(step, lastStep);
  const scene = useMemo(
    () => (system && result ? jacobiScene(system, result, k) : null),
    [system, result, k],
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

  const reorder = (current: LinearSystem, order: number[]) => {
    changeCells(draftFromSystem(applyRowOrder(current, order)));
    setReorderNotice('Filas reordenadas: A y b cambiaron de orden juntos.');
  };

  return (
    <div className="max-w-6xl">
      <h1 className="font-bold text-3xl tracking-tight">{module?.name}</h1>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        Parte de x⁽⁰⁾ y calcula cada componente con los valores de la iteración
        anterior, hasta que{' '}
        <Tex math="\max_i \big|x_i^{(k)} - x_i^{(k-1)}\big| \le \text{tol}" />.
      </p>
      <div className="formula mt-4 grid gap-2 overflow-x-auto sm:grid-cols-2">
        <div>
          <p className="text-muted text-sm">Por componentes</p>
          <Tex math={COMPONENT_FORMULA} display />
        </div>
        <div>
          <p className="text-muted text-sm">Forma del curso</p>
          <Tex math={COURSE_FORMULA} display />
        </div>
      </div>

      <section aria-labelledby="jacobi-sistema" className="mt-8">
        <h2 id="jacobi-sistema" className="sr-only">
          Sistema
        </h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <MatrixEditor cells={cells} onCellsChange={changeCells} />
          <ExamplePicker
            examples={JACOBI_EXAMPLES}
            onPick={(data) => changeCells(draftFromSystem(data))}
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
        aria-label="Parámetros"
        className="mt-4 grid gap-6 border-grid border-y py-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_minmax(0,1fr)]"
      >
        <InitialVectorInput
          id="jacobi-x0"
          names={names}
          texts={x0Draft}
          onChange={setX0Texts}
        />
        <ToleranceInput
          id="jacobi-tol"
          value={tol}
          onChange={setTol}
          onValidityChange={setTolValid}
        />
        <div className="space-y-4">
          <ParamInput
            id="jacobi-maxiter"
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
          <section aria-labelledby="jacobi-resultado" className="mt-8">
            <h2 id="jacobi-resultado" className="font-semibold text-xl">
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
                  ε = max|aᵢᵢ|·tol: si el error entre iteraciones baja de tol,
                  el residuo ‖Ax − b‖∞ = ‖D(x⁽ᵏ⁾ − x⁽ᵏ⁺¹⁾)‖∞ queda por debajo de
                  ε.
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
            <div className="formula mt-4 overflow-x-auto">
              <p className="text-muted text-sm">
                Forma del curso con los números del sistema
              </p>
              <Tex
                math={`${matrixTex(result.solution.D)} X^{(k+1)} = ${matrixTex(result.solution.DminusA)} X^{(k)} + ${vectorTex(system.b)}`}
                display
              />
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
              <StepExplainer {...explainJacobiStep(system, result, k, tol)} />
            </div>

            <div
              role="tablist"
              aria-label="Vista de las iteraciones"
              className="mt-8 flex border-grid border-b"
            >
              <button
                type="button"
                role="tab"
                id="jacobi-tab-tabla"
                aria-selected={tab === 'tabla'}
                aria-controls="jacobi-panel-tabla"
                onClick={() => setTab('tabla')}
                className={tabButton(tab === 'tabla')}
              >
                Tabla
              </button>
              <button
                type="button"
                role="tab"
                id="jacobi-tab-simulador"
                aria-selected={tab === 'simulador'}
                aria-controls="jacobi-panel-simulador"
                onClick={() => setTab('simulador')}
                className={tabButton(tab === 'simulador')}
              >
                Simulador
              </button>
            </div>

            {tab === 'tabla' ? (
              <div
                role="tabpanel"
                id="jacobi-panel-tabla"
                aria-labelledby="jacobi-tab-tabla"
                className="pt-5"
              >
                <IterationTable
                  rows={rows}
                  columns={jacobiColumns(names)}
                  converged={result.converged}
                  caption="Iteraciones de Jacobi"
                  errorLabel="‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞"
                  selectedK={k}
                  onSelect={setStep}
                  fileName="jacobi"
                  decimals={decimals}
                  onDecimalsChange={setDecimals}
                />
              </div>
            ) : (
              <div
                role="tabpanel"
                id="jacobi-panel-simulador"
                aria-labelledby="jacobi-tab-simulador"
                className="grid gap-8 pt-5"
              >
                {scene && scene.kind !== 'none' ? (
                  <div>
                    <p className="mb-3 max-w-[65ch] text-muted">
                      {n === 3 ? 'Los planos' : 'Las rectas'} del sistema y la
                      trayectoria x⁽⁰⁾ → … → x⁽{superscript(k)}⁾. Cada flecha es
                      una iteración; el punto grande es la iteración elegida en
                      la tabla.
                    </p>
                    <Plot3D
                      traces={scene.traces}
                      range={scene.range}
                      description={`Trayectoria de Jacobi hasta la iteración ${k}, en el punto (${result.steps[k].x.map(texNumber).join(', ')}).`}
                    />
                  </div>
                ) : (
                  <p className="max-w-[65ch] text-muted">
                    Con {n} incógnitas el sistema no se puede dibujar en 3D. La
                    gráfica de convergencia sí muestra cómo cambia el error.
                  </p>
                )}
                <ConvergenceChart
                  errors={jacobiErrors(result)}
                  tolerance={tol}
                  step={k}
                  onStepChange={setStep}
                />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
