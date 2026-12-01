import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Tex } from '@/components/Tex';
import { parseExpression } from '@/core/parsers/expression';
import {
  insertSnippet,
  replaceDoubleStar,
  type Snippet,
} from '@/core/textInsert';

interface PaletteKey {
  label: string;
  /** Read by screen readers and shown on hover. */
  title: string;
  snippet: Snippet;
}

/** Buttons write mathjs syntax; the preview shows the math (sqrt() as √). */
const PALETTE: PaletteKey[] = [
  { label: 'x', title: 'Variable x', snippet: { before: 'x' } },
  { label: 'y', title: 'Variable y', snippet: { before: 'y' } },
  { label: '^', title: 'Potencia', snippet: { before: '^' } },
  {
    label: '√',
    title: 'Raíz cuadrada',
    snippet: { before: 'sqrt(', after: ')' },
  },
  { label: 'sin', title: 'Seno', snippet: { before: 'sin(', after: ')' } },
  { label: 'cos', title: 'Coseno', snippet: { before: 'cos(', after: ')' } },
  { label: 'tan', title: 'Tangente', snippet: { before: 'tan(', after: ')' } },
  {
    label: 'exp',
    title: 'Exponencial',
    snippet: { before: 'exp(', after: ')' },
  },
  {
    label: 'ln',
    title: 'Logaritmo natural',
    snippet: { before: 'ln(', after: ')' },
  },
  {
    label: 'log',
    title: 'Logaritmo en base 10',
    snippet: { before: 'log(', after: ')' },
  },
  { label: 'π', title: 'Número pi', snippet: { before: 'pi' } },
  { label: 'e', title: 'Número e', snippet: { before: 'e' } },
  { label: '( )', title: 'Paréntesis', snippet: { before: '(', after: ')' } },
  {
    label: '|x|',
    title: 'Valor absoluto',
    snippet: { before: 'abs(', after: ')' },
  },
];

export interface EquationTemplate {
  label: string;
  values: string[];
}

/**
 * One-click templates for a 2×2 system f₁ = 0, f₂ = 0: the three of HU-04
 * and two from the course slides (N-1 and N-4 in docs/ejercicios-curso.md).
 */
export const SYSTEM_TEMPLATES: EquationTemplate[] = [
  { label: 'Circunferencia y recta', values: ['x^2 + y^2 - 4', 'x - y'] },
  { label: 'Parábola y elipse', values: ['y - x^2 + 1', 'x^2/4 + y^2 - 1'] },
  {
    label: 'Sistema con exp y sin',
    values: ['exp(x) + y - 2', 'sin(x) + y^2 - 1'],
  },
  {
    label: 'Ejemplo de clase',
    values: ['x^2 + x*y - 10 = 0', 'y + 3x*y^2 = 57'],
  },
  { label: 'Mezcla química', values: ['x^2 + y^2 = 4', 'e^x - y = 1'] },
];

interface EquationEditorProps {
  /** One field per label, e.g. ["f₁(x, y) = 0", "f₂(x, y) = 0"]. */
  labels: string[];
  values: string[];
  onChange: (values: string[]) => void;
  /** Defaults to the HU-04 templates when there are two fields. */
  templates?: EquationTemplate[];
}

const smallButton =
  'rounded-md border border-grid bg-surface px-2.5 py-1 text-sm hover:border-accent';

/** The typed text with the character at `position` marked. */
function MarkedSource({ text, position }: { text: string; position: number }) {
  const marked = text[position];
  return (
    <code className="mt-1 block overflow-x-auto whitespace-pre font-mono text-sm">
      {text.slice(0, position)}
      <mark className="rounded-sm bg-bad px-px text-paper">
        {marked ?? ' '}
      </mark>
      {marked === undefined ? '' : text.slice(position + 1)}
    </code>
  );
}

export function EquationEditor({
  labels,
  values,
  onChange,
  templates = labels.length === 2 ? SYSTEM_TEMPLATES : [],
}: EquationEditorProps) {
  const baseId = useId();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [active, setActive] = useState(0);
  // Caret to restore after a palette insert or the ** shortcut.
  const pending = useRef<{ index: number; caret: number } | null>(null);

  useLayoutEffect(() => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    const input = inputs.current[target.index];
    input?.focus();
    input?.setSelectionRange(target.caret, target.caret);
  });

  const setValue = (index: number, text: string, caret: number) => {
    pending.current = { index, caret };
    onChange(values.map((value, i) => (i === index ? text : value)));
  };

  const insert = (snippet: Snippet) => {
    const input = inputs.current[active];
    const value = values[active] ?? '';
    const start = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? value.length;
    const { text, caret } = insertSnippet(value, start, end, snippet);
    setValue(active, text, caret);
  };

  return (
    <div>
      {templates.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">Plantillas</span>
          {templates.map((template) => (
            <button
              key={template.label}
              type="button"
              onClick={() => onChange(template.values)}
              className={smallButton}
            >
              {template.label}
            </button>
          ))}
        </div>
      )}

      <div
        role="toolbar"
        aria-label="Símbolos y funciones"
        className="mt-4 flex flex-wrap gap-1.5"
      >
        {PALETTE.map((key) => (
          <button
            key={key.label}
            type="button"
            title={key.title}
            aria-label={key.title}
            // Keep the caret in the field when clicking.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => insert(key.snippet)}
            className="min-w-10 rounded-md border border-grid bg-surface px-2 py-1.5 font-mono text-sm hover:border-accent hover:text-accent"
          >
            {key.label}
          </button>
        ))}
      </div>
      <p className="mt-1 text-muted text-sm">
        Los botones escriben en el campo{' '}
        {labels.length > 1 ? `activo (${labels[active]})` : 'de abajo'}. Puedes
        escribir 2x, 3xy o x(y+1) sin el signo «*», ** equivale a ^ y se acepta
        la ecuación completa con «=», por ejemplo y + 3xy^2 = 57.
      </p>

      <div className="mt-4 space-y-6">
        {labels.map((label, index) => {
          const value = values[index] ?? '';
          const result = parseExpression(value);
          const empty = value.trim() === '';
          const error = !result.ok && !empty ? result.errors[0] : null;
          const id = `${baseId}-${index}`;
          return (
            <div key={label}>
              <label htmlFor={id} className="font-medium">
                {label}
              </label>
              <input
                ref={(element) => {
                  inputs.current[index] = element;
                }}
                id={id}
                type="text"
                value={value}
                autoComplete="off"
                spellCheck={false}
                onFocus={() => setActive(index)}
                onChange={(event) => {
                  const caret =
                    event.target.selectionStart ?? event.target.value.length;
                  const next = replaceDoubleStar(event.target.value, caret);
                  setValue(index, next.text, next.caret);
                }}
                aria-invalid={error !== null}
                aria-describedby={`${id}-estado`}
                className={`mt-1 block w-full max-w-xl rounded-md border bg-surface px-3 py-2 font-mono aria-invalid:border-bad ${
                  index === active ? 'border-accent/60' : 'border-grid'
                }`}
              />
              <div
                id={`${id}-estado`}
                aria-live="polite"
                className="mt-2 min-h-8"
              >
                {result.ok && result.equationTex === null && (
                  <div className="formula overflow-x-auto">
                    <Tex math={`${result.tex} = 0`} display />
                  </div>
                )}
                {result.ok && result.equationTex !== null && (
                  <>
                    <div className="formula overflow-x-auto">
                      <Tex math={result.equationTex} display />
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-muted text-sm">
                      <span>Forma f(x, y) = 0:</span>
                      <span className="overflow-x-auto">
                        <Tex math={`${result.tex} = 0`} />
                      </span>
                    </div>
                  </>
                )}
                {empty && (
                  <p className="text-muted text-sm">
                    Escribe la expresión o elige una plantilla.
                  </p>
                )}
                {error && (
                  <div className="text-bad text-sm">
                    <p>{error.message}</p>
                    {error.position !== undefined && (
                      <MarkedSource text={value} position={error.position} />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
