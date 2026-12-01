import { useMemo, useState } from 'react';
import { ConvergenceChart } from '@/components/ConvergenceChart';
import { EquationEditor } from '@/components/EquationEditor';
import { ExamplePicker } from '@/components/ExamplePicker';
import { InitialVectorInput } from '@/components/InitialVectorInput';
import { IterationTable } from '@/components/IterationTable';
import { ParamInput } from '@/components/ParamInput';
import { Plot3D } from '@/components/Plot3D';
import { PARAM_FIELDS } from '@/components/paramFields';
import { StepPlayer } from '@/components/StepPlayer';
import { Tex } from '@/components/Tex';
import { ToleranceInput } from '@/components/ToleranceInput';
import { VerificationBadge } from '@/components/VerificationBadge';
import {
  buildNewtonSystem,
  NEWTON_COLUMNS,
  newton,
  newtonRows,
} from '@/core/math/newton';
import { parseDecimal } from '@/core/parsers/number';
import { readInitialVector } from '@/core/parsers/numericExpression';
import { validateNewton } from '@/core/validators/newton';
import { PARAM_DEFAULTS } from '@/core/validators/params';
import { newtonEpsilon, verifyNewton } from '@/core/verifiers/newton';
import { texNumber } from '@/modules/jacobi/explain';
import { findModule } from '@/modules/moduleRegistry';
import type { AxisRange, PlotRange } from '@/visualization/common';
import { newtonErrors, newtonRange, newtonScene } from '@/visualization/newton';
import { clampStep } from '@/visualization/player';
import { NEWTON_EXAMPLES, type NewtonExample } from './examples';
import { explainNewtonStep, newtonStages } from './explain';

type Tab = 'tabla' | 'simulador';

const tabButton = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 font-medium ${active ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`;

const NAMES = ['x', 'y'];
const LABELS = ['f₁(x, y) = 0', 'f₂(x, y) = 0'];
const DEFAULT = NEWTON_EXAMPLES[0].data;

const fieldClass =
  'mt-0.5 w-24 rounded-md border border-grid bg-surface px-2 py-1 font-mono text-sm tabular-nums aria-invalid:border-bad';

/** Editable [min, max] of the x and y axes, as text. */
type RangeTexts = { x: [string, string]; y: [string, string] };

const rangeTexts = (range: PlotRange): RangeTexts => ({
  x: [String(+range.x[0].toPrecision(4)), String(+range.x[1].toPrecision(4))],
  y: [String(+range.y[0].toPrecision(4)), String(+range.y[1].toPrecision(4))],
});

/** The range typed by hand, or null with the reason it is not usable. */
function readRange(texts: RangeTexts): PlotRange | string {
  const axis = (pair: [string, string], name: string): AxisRange | string => {
    const [min, max] = pair.map(parseDecimal);
    if (min === null || max === null)
      return `Escribe dos números para ${name}.`;
    if (!(min < max))
      return `En ${name}, el mínimo debe ser menor que el máximo.`;
    return [min, max];
  };
  const x = axis(texts.x, 'x');
  if (typeof x === 'string') return x;
  const y = axis(texts.y, 'y');
  if (typeof y === 'string') return y;
  return { x, y };
}

/** Module of HU-24 to HU-27 (with HU-05 and HU-31): Newton-Raphson 2×2. */
export default function NewtonPage() {
  const module = findModule('newton');
  const [equations, setEquations] = useState<string[]>(DEFAULT.equations);
  const [x0Texts, setX0Texts] = useState<string[]>(DEFAULT.x0);
  const [tol, setTol] = useState<number>(PARAM_DEFAULTS.tol);
  const [maxIter, setMaxIter] = useState<number>(PARAM_DEFAULTS.maxIter);
  const [tolValid, setTolValid] = useState(true);
  const [maxIterValid, setMaxIterValid] = useState(true);
  const [decimals, setDecimals] = useState(4);
  const [roundAsInClass, setRoundAsInClass] = useState(false);
  const [tab, setTab] = useState<Tab>('tabla');
  const [step, setStep] = useState(0);
  const [manualRange, setManualRange] = useState<RangeTexts | null>(null);

  const pair = useMemo(
    () => [equations[0] ?? '', equations[1] ?? ''] as [string, string],
    [equations],
  );
  // Keyed by the text so that x⁽⁰⁾ keeps its identity between renders.
  const x0Key = JSON.stringify(x0Texts);
  const x0 = useMemo(
    () => readInitialVector(JSON.parse(x0Key) as string[]).values,
    [x0Key],
  );
  const system = useMemo(() => buildNewtonSystem(pair), [pair]);
  const validation = useMemo(
    () => validateNewton({ equations: pair, x0: x0 ?? [0, 0], tol, maxIter }),
    [pair, x0, tol, maxIter],
  );
  const canRun = Boolean(
    system && x0 && validation.ok && tolValid && maxIterValid,
  );
  const result = useMemo(
    () =>
      canRun && system && x0
        ? newton(system, {
            x0,
            tol,
            maxIter,
            rounding: { enabled: roundAsInClass, decimals },
          })
        : null,
    [canRun, system, x0, tol, maxIter, roundAsInClass, decimals],
  );
  const verification = useMemo(
    () => (result ? verifyNewton(result, newtonEpsilon(result, tol)) : null),
    [result, tol],
  );

  const lastStep = result ? result.steps.length - 1 : 0;
  const k = clampStep(step, lastStep);
  const autoRange = useMemo(
    () => (result ? newtonRange(result) : null),
    [result],
  );
  const typedRange = useMemo(
    () => (manualRange ? readRange(manualRange) : null),
    [manualRange],
  );
  const rangeError = typeof typedRange === 'string' ? typedRange : null;
  const range =
    typedRange && typeof typedRange !== 'string' ? typedRange : undefined;
  const scene = useMemo(
    () =>
      system && result && tab === 'simulador'
        ? newtonScene(system, result, k, { range })
        : null,
    [system, result, k, range, tab],
  );
  const rows = useMemo(
    () => (result ? newtonRows(result.steps) : []),
    [result],
  );
  const current = result ? result.steps[k] : null;

  const loadExample = (data: NewtonExample) => {
    setEquations(data.equations);
    setX0Texts(data.x0);
    setStep(0);
    setManualRange(null);
  };

  return (
    <div className="max-w-6xl">
      <h1 className="font-bold text-3xl tracking-tight">{module?.name}</h1>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        En cada paso reemplaza f₁ y f₂ por sus planos tangentes en (xₖ, yₖ) y
        resuelve ese sistema lineal con la inversa de J, hasta que{' '}
        <Tex math="\max\big(|x_{k+1} - x_k|,\, |y_{k+1} - y_k|\big) \le \text{tol}" />
        .
      </p>
      <div className="formula mt-4 overflow-x-auto">
        <Tex
          math="\mathbf{x}_{k+1} = \mathbf{x}_k - J(\mathbf{x}_k)^{-1} F(\mathbf{x}_k),\qquad J^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}"
          display
        />
      </div>

      <section aria-labelledby="newton-sistema" className="mt-8">
        <h2 id="newton-sistema" className="sr-only">
          Sistema
        </h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div>
            <EquationEditor
              labels={LABELS}
              values={equations}
              onChange={(next) => {
                setEquations(next);
                setStep(0);
                setManualRange(null);
              }}
            />
            {system && (
              <div className="mt-6">
                <h3 className="font-semibold">Jacobiano</h3>
                <p className="text-muted text-sm">
                  Las cuatro derivadas parciales, calculadas y simplificadas.
                </p>
                <div className="formula mt-2 overflow-x-auto">
                  <Tex
                    math={`J(x, y) = \\begin{pmatrix} \\dfrac{\\partial f_1}{\\partial x} & \\dfrac{\\partial f_1}{\\partial y} \\\\[1ex] \\dfrac{\\partial f_2}{\\partial x} & \\dfrac{\\partial f_2}{\\partial y} \\end{pmatrix} = \\begin{pmatrix} ${system.jacobianTex.map((row) => row.join(' & ')).join(' \\\\[1ex] ')} \\end{pmatrix}`}
                    display
                  />
                </div>
              </div>
            )}
          </div>
          <ExamplePicker
            examples={NEWTON_EXAMPLES}
            onPick={loadExample}
            title="Ejemplos del curso"
          />
        </div>
      </section>

      <section
        aria-label="Parámetros"
        className="mt-8 grid gap-6 border-grid border-y py-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_minmax(0,1fr)]"
      >
        <InitialVectorInput
          id="newton-x0"
          names={NAMES}
          texts={x0Texts}
          onChange={(texts) => {
            setX0Texts(texts);
            setStep(0);
          }}
        />
        <ToleranceInput
          id="newton-tol"
          value={tol}
          onChange={setTol}
          onValidityChange={setTolValid}
        />
        <div className="space-y-4">
          <ParamInput
            id="newton-maxiter"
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

      {!validation.ok && (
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
      {!x0 && (
        <p className="mt-6 text-muted">
          Corrige el punto inicial (x₀, y₀) para iterar.
        </p>
      )}

      {result && verification && current && (
        <>
          <section aria-labelledby="newton-resultado" className="mt-8">
            <h2 id="newton-resultado" className="font-semibold text-xl">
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
                  math={`(x_{${result.iterations}},\\, y_{${result.iterations}}) = (${result.solution.x.map(texNumber).join(',\\ ')})`}
                  display
                />
              </div>
              <div className="flex flex-col gap-2">
                <VerificationBadge
                  result={verification}
                  residualLabel="max(|f₁|, |f₂|)"
                />
                <p className="max-w-[48ch] text-muted text-sm">
                  ε = max(1, ‖J‖∞)·tol, con J en el último punto: cerca de la
                  raíz F(x) ≈ J·(x − x*), así que un paso menor que tol deja el
                  residuo por debajo de ‖J‖∞·tol.
                </p>
                {roundAsInClass && !verification.ok && result.converged && (
                  <p className="max-w-[48ch] text-muted text-sm">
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

            <section
              aria-label={`Iteración desde el punto ${k}`}
              aria-live="polite"
              className="mt-6 border-accent border-l-4 bg-surface px-4 py-4"
            >
              <h3 className="font-semibold text-accent">
                Desde (x{subscript(k)}, y{subscript(k)}) = (
                {current.x.map(plain).join(', ')})
              </h3>
              <ol className="mt-3 grid gap-3">
                {newtonStages(current).map((stage, i) => (
                  <li
                    key={stage.title}
                    className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center"
                  >
                    <span className="font-medium">
                      <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full border border-accent text-accent text-sm">
                        {i + 1}
                      </span>
                      {stage.title}
                    </span>
                    <div className="formula overflow-x-auto">
                      <Tex math={stage.tex} display />
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-3 max-w-[65ch] space-y-1">
                {explainNewtonStep(result, k, tol).map((sentence) => (
                  <p key={sentence}>{sentence}</p>
                ))}
              </div>
            </section>

            <div
              role="tablist"
              aria-label="Vista de las iteraciones"
              className="mt-8 flex border-grid border-b"
            >
              {(['tabla', 'simulador'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`newton-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`newton-panel-${id}`}
                  onClick={() => setTab(id)}
                  className={tabButton(tab === id)}
                >
                  {id === 'tabla' ? 'Tabla' : 'Simulador'}
                </button>
              ))}
            </div>

            {tab === 'tabla' ? (
              <div
                role="tabpanel"
                id="newton-panel-tabla"
                aria-labelledby="newton-tab-tabla"
                className="pt-5"
              >
                <IterationTable
                  rows={rows}
                  columns={NEWTON_COLUMNS}
                  converged={result.converged}
                  caption="Iteraciones de Newton-Raphson"
                  errorLabel="max|Δ|"
                  selectedK={k}
                  onSelect={setStep}
                  fileName="newton"
                  decimals={decimals}
                  onDecimalsChange={setDecimals}
                />
              </div>
            ) : (
              <div
                role="tabpanel"
                id="newton-panel-simulador"
                aria-labelledby="newton-tab-simulador"
                className="grid gap-8 pt-5"
              >
                <div>
                  <p className="mb-3 max-w-[65ch] text-muted">
                    Las superficies z = f₁ y z = f₂ cortan el plano z = 0 en sus
                    curvas de nivel cero; donde esas curvas se cruzan hay una
                    solución. En el paso k aparecen los planos tangentes: sus
                    rectas de corte con z = 0 (punteadas) se cruzan en el punto
                    siguiente.
                  </p>
                  <fieldset className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <legend className="mb-1 font-medium">Rango de x e y</legend>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={manualRange === null}
                        onChange={(event) =>
                          setManualRange(
                            event.target.checked || !autoRange
                              ? null
                              : rangeTexts(range ?? autoRange),
                          )
                        }
                        className="size-4 accent-accent"
                      />
                      Automático, alrededor de la trayectoria
                    </label>
                    {manualRange &&
                      (['x', 'y'] as const).map((axis) =>
                        [0, 1].map((end) => (
                          <label
                            key={`${axis}-${end}`}
                            className="text-muted text-sm"
                          >
                            {axis} {end === 0 ? 'mín.' : 'máx.'}
                            <input
                              type="text"
                              inputMode="decimal"
                              value={manualRange[axis][end]}
                              aria-invalid={rangeError !== null}
                              onChange={(event) => {
                                const next: RangeTexts = {
                                  x: [...manualRange.x],
                                  y: [...manualRange.y],
                                };
                                next[axis][end] = event.target.value;
                                setManualRange(next);
                              }}
                              className={`block ${fieldClass}`}
                            />
                          </label>
                        )),
                      )}
                  </fieldset>
                  {rangeError && (
                    <p role="alert" className="mb-3 text-bad text-sm">
                      {rangeError} Se usa el rango automático mientras tanto.
                    </p>
                  )}
                  {scene && (
                    <Plot3D
                      traces={scene.traces}
                      range={scene.range}
                      height={520}
                      description={`Superficies de f₁ y f₂, sus curvas de nivel cero y la trayectoria de Newton hasta (${current.x.map(plain).join(', ')}).`}
                    />
                  )}
                </div>
                <ConvergenceChart
                  errors={newtonErrors(result)}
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

/** A number in plain text: 6 significant digits and a real minus sign. */
const plain = (value: number) =>
  String(Number(value.toPrecision(6))).replace('-', '−');

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
function subscript(k: number): string {
  return String(k).replace(/\d/g, (d) => SUBSCRIPTS[Number(d)]);
}
