import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { formatCompact } from '@/core/format';
import { parseDecimal, validateParam } from '@/core/validators/params';

interface ParamInputProps {
  id: string;
  label: string;
  help: string;
  rangeText: string;
  schema: z.ZodType<number>;
  value: number;
  defaultValue: number;
  /** Called only with valid values. */
  onChange: (value: number) => void;
  /** Lets the parent block the computation while the value is invalid. */
  onValidityChange?: (valid: boolean) => void;
}

/** Exact text for a number: 1e-6 instead of 0.000001. */
function toInputText(x: number): string {
  return x !== 0 && Math.abs(x) < 1e-3 ? x.toExponential() : String(x);
}

export function ParamInput({
  id,
  label,
  help,
  rangeText,
  schema,
  value,
  defaultValue,
  onChange,
  onValidityChange,
}: ParamInputProps) {
  const [text, setText] = useState(() => toInputText(value));

  // Follow changes made by the parent, but keep what the user is typing.
  useEffect(() => {
    setText((current) =>
      parseDecimal(current) === value ? current : toInputText(value),
    );
  }, [value]);

  // Derived from the text, so an invalid value from the parent is flagged too.
  const check = validateParam(schema, text);
  const error = check.ok ? null : check.error;

  const update = (raw: string) => {
    setText(raw);
    const next = validateParam(schema, raw);
    onValidityChange?.(next.ok);
    if (next.ok) onChange(next.value);
  };

  const isDefault = check.ok && check.value === defaultValue;
  const helpId = `${id}-ayuda`;
  const rangeId = `${id}-rango`;
  const errorId = `${id}-error`;

  return (
    <div>
      <div className="relative flex items-center gap-1">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span className="group inline-flex">
          <button
            type="button"
            aria-label={`Ayuda: ${label}`}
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
            {help}
          </span>
        </span>
      </div>
      <div className="mt-1 flex items-center gap-3">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => update(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby={error === null ? rangeId : `${rangeId} ${errorId}`}
          className="w-36 rounded-md border border-grid bg-surface px-2.5 py-1.5 font-mono tabular-nums aria-invalid:border-bad aria-invalid:outline-bad"
        />
        {!isDefault && (
          <button
            type="button"
            onClick={() => update(toInputText(defaultValue))}
            className="text-accent text-sm underline"
          >
            Restablecer
          </button>
        )}
      </div>
      <p id={rangeId} className="mt-1 text-muted text-sm">
        {rangeText}. Por defecto, {formatCompact(defaultValue)}.
      </p>
      <p id={errorId} aria-live="polite" className="text-bad text-sm">
        {error}
      </p>
    </div>
  );
}
