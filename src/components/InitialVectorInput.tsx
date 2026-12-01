import { Tex } from '@/components/Tex';
import {
  parseNumericExpression,
  zeroInitialVector,
} from '@/core/parsers/numericExpression';
import { variableLabel, variableLatex } from '@/core/variables';

interface InitialVectorInputProps {
  id: string;
  /** Variable names, e.g. ['x', 'y', 'z'] or ['x1', …, 'x6']. */
  names: string[];
  /** What the user typed for each component. */
  texts: string[];
  onChange: (texts: string[]) => void;
}

const formatValue = (value: number) => String(Number(value.toPrecision(8)));

/**
 * HU-05: the initial point x⁽⁰⁾, 0 by default. Each component accepts a
 * number or an expression (pi/9, sqrt(2)); a preview shows what was read.
 * Shared by Jacobi, Gauss-Seidel/SOR and Newton.
 */
export function InitialVectorInput({
  id,
  names,
  texts,
  onChange,
}: InitialVectorInputProps) {
  const isZero = texts.every((text) => text.trim() === '0');
  const helpId = `${id}-ayuda`;

  return (
    <fieldset aria-describedby={helpId}>
      <legend className="relative flex items-center gap-1 font-medium">
        <span>
          Punto inicial <Tex math="x^{(0)}" />
        </span>
        <span className="group inline-flex">
          <button
            type="button"
            aria-label="Ayuda: punto inicial"
            aria-describedby={helpId}
            className="flex size-6 items-center justify-center rounded-full text-muted hover:text-accent"
          >
            <span aria-hidden="true">ⓘ</span>
          </button>
          <span
            role="tooltip"
            id={helpId}
            className="absolute top-full left-0 z-20 mt-1 hidden w-72 max-w-full rounded-md bg-ink px-3 py-2 text-paper text-sm group-focus-within:block group-hover:block"
          >
            La primera aproximación de la que parte el método. Acepta números y
            expresiones como pi/9 o sqrt(2).
          </span>
        </span>
      </legend>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
        {names.map((name, i) => {
          const check = parseNumericExpression(texts[i] ?? '');
          const inputId = `${id}-${i}`;
          const noteId = `${inputId}-nota`;
          const isPlain = check.ok && String(check.value) === texts[i]?.trim();
          return (
            <div key={name} className="w-36">
              <label htmlFor={inputId} className="text-muted text-sm">
                <Tex math={`${variableLatex(name)}^{(0)}`} />
              </label>
              <input
                id={inputId}
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={texts[i] ?? ''}
                onChange={(event) =>
                  onChange(
                    texts.map((text, j) =>
                      j === i ? event.target.value : text,
                    ),
                  )
                }
                aria-invalid={!check.ok}
                aria-describedby={noteId}
                aria-label={`${variableLabel(name)} inicial`}
                className="mt-0.5 w-full rounded-md border border-grid bg-surface px-2.5 py-1.5 font-mono tabular-nums aria-invalid:border-bad aria-invalid:outline-bad"
              />
              <p
                id={noteId}
                aria-live="polite"
                className={`mt-0.5 text-sm ${check.ok ? 'text-muted' : 'text-bad'}`}
              >
                {check.ok
                  ? !isPlain && (
                      <Tex
                        math={`${check.tex} \\approx ${formatValue(check.value)}`}
                      />
                    )
                  : check.error}
              </p>
            </div>
          );
        })}
      </div>
      {!isZero && (
        <button
          type="button"
          onClick={() => onChange(zeroInitialVector(names.length))}
          className="mt-1 text-accent text-sm underline"
        >
          Restablecer a 0
        </button>
      )}
    </fieldset>
  );
}
