import { useState } from 'react';
import { ParamInput } from '@/components/ParamInput';
import { PARAM_FIELDS } from '@/components/paramFields';
import { Tex } from '@/components/Tex';
import { latexNumber } from '@/core/latex';
import { TOL_DECIMALS, toleranceFromDecimals } from '@/core/validators/params';

type Mode = 'value' | 'decimals';

interface ToleranceInputProps {
  id: string;
  value: number;
  /** Called only with valid tolerances. */
  onChange: (tol: number) => void;
  onValidityChange?: (valid: boolean) => void;
  /**
   * Start in "n decimales" mode with this n (e.g. a preloaded exercise).
   * Read on mount: give the component a new key to apply another one.
   */
  initialDecimals?: number;
}

const modeButton = (active: boolean) =>
  `px-3 py-1 font-medium text-sm ${active ? 'bg-accent-soft text-accent' : 'bg-surface hover:bg-accent-soft/50'}`;

/**
 * HU-05: the tolerance typed directly (1e-6) or as "n decimales", as in
 * class: tol = 0.5·10⁻ⁿ. Shared by Jacobi, Gauss-Seidel/SOR and Newton.
 */
export function ToleranceInput({
  id,
  value,
  onChange,
  onValidityChange,
  initialDecimals,
}: ToleranceInputProps) {
  const [mode, setMode] = useState<Mode>(
    initialDecimals === undefined ? 'value' : 'decimals',
  );
  const [decimals, setDecimals] = useState<number>(
    initialDecimals ?? TOL_DECIMALS.default,
  );

  const changeMode = (next: Mode) => {
    setMode(next);
    onValidityChange?.(true);
    if (next === 'decimals') onChange(toleranceFromDecimals(decimals));
  };

  const changeDecimals = (n: number) => {
    setDecimals(n);
    onChange(toleranceFromDecimals(n));
  };

  return (
    <div>
      <fieldset className="mb-2 flex items-center gap-2">
        <legend className="sr-only">Cómo escribir la tolerancia</legend>
        <div className="inline-flex overflow-hidden rounded-md border border-grid">
          <button
            type="button"
            aria-pressed={mode === 'value'}
            onClick={() => changeMode('value')}
            className={modeButton(mode === 'value')}
          >
            Valor
          </button>
          <button
            type="button"
            aria-pressed={mode === 'decimals'}
            onClick={() => changeMode('decimals')}
            className={`border-grid border-l ${modeButton(mode === 'decimals')}`}
          >
            n decimales
          </button>
        </div>
      </fieldset>
      {mode === 'value' ? (
        <ParamInput
          id={id}
          {...PARAM_FIELDS.tol}
          value={value}
          onChange={onChange}
          onValidityChange={onValidityChange}
        />
      ) : (
        <>
          <ParamInput
            id={`${id}-decimales`}
            {...PARAM_FIELDS.tolDecimals}
            value={decimals}
            onChange={changeDecimals}
            onValidityChange={onValidityChange}
          />
          <p className="text-sm">
            <Tex
              math={`\\text{tol} = 0.5 \\cdot 10^{-${decimals}} = ${latexNumber(toleranceFromDecimals(decimals))}`}
            />
          </p>
        </>
      )}
    </div>
  );
}
