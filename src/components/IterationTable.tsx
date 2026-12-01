import { useEffect, useId, useState } from 'react';
import { iterationRowsToTable, toCSV, toTSV } from '@/core/export';
import { formatNumber } from '@/core/format';
import type { IterationColumn, IterationRow } from '@/core/types';

const DECIMAL_OPTIONS = [4, 6, 8, 10] as const;

interface IterationTableProps<TColumn extends string> {
  rows: IterationRow<TColumn>[];
  columns: IterationColumn<TColumn>[];
  converged: boolean;
  caption: string;
  errorLabel?: string;
  /** Highlights this iteration; used to sync with the plot. */
  selectedK?: number;
  /** Without it, rows are not selectable. */
  onSelect?: (k: number) => void;
  /** Name of the downloaded file, without extension. */
  fileName?: string;
  /**
   * Controlled decimals, e.g. shared with "Redondear como en clase" (HU-31).
   * Without them the table keeps its own choice.
   */
  decimals?: number;
  onDecimalsChange?: (decimals: number) => void;
}

const toolbarButton =
  'rounded-md border border-grid bg-surface px-3 py-1.5 font-medium text-sm hover:border-accent disabled:opacity-50 disabled:hover:border-grid';

export function IterationTable<TColumn extends string>({
  rows,
  columns,
  converged,
  caption,
  errorLabel = 'Error',
  selectedK,
  onSelect,
  fileName = 'iteraciones',
  decimals: controlledDecimals,
  onDecimalsChange,
}: IterationTableProps<TColumn>) {
  const [ownDecimals, setOwnDecimals] = useState<number>(6);
  const decimals = controlledDecimals ?? ownDecimals;
  const setDecimals = (next: number) => {
    setOwnDecimals(next);
    onDecimalsChange?.(next);
  };
  const [notice, setNotice] = useState('');
  const decimalsId = useId();

  useEffect(() => {
    if (notice === '') return;
    const timer = window.setTimeout(() => setNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const exportTable = () =>
    iterationRowsToTable(rows, columns, decimals, errorLabel);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toTSV(exportTable()));
      setNotice('Tabla copiada. Pégala en Excel o Google Sheets.');
    } catch {
      setNotice('No se pudo copiar la tabla. Usa Descargar CSV.');
    }
  };

  const download = () => {
    // The BOM makes Excel read the file as UTF-8 (subscripts, ‖ and ∞).
    const blob = new Blob([`﻿${toCSV(exportTable())}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const last = rows.at(-1);
  const empty = rows.length === 0;

  return (
    <section aria-label={caption}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="font-semibold text-lg">{caption}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={decimalsId} className="text-muted text-sm">
            Decimales
          </label>
          <select
            id={decimalsId}
            value={decimals}
            onChange={(event) => setDecimals(Number(event.target.value))}
            className="rounded-md border border-grid bg-surface px-2 py-1.5 text-sm"
          >
            {DECIMAL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={copy}
            disabled={empty}
            className={toolbarButton}
          >
            Copiar
          </button>
          <button
            type="button"
            onClick={download}
            disabled={empty}
            className={toolbarButton}
          >
            Descargar CSV
          </button>
        </div>
      </div>
      <p aria-live="polite" className="mt-1 min-h-5 text-muted text-sm">
        {notice}
      </p>

      {empty || !last ? (
        <p className="mt-2 border border-grid border-dashed px-4 py-6 text-muted">
          Todavía no hay iteraciones. Cuando calcules, aquí aparecerá cada paso.
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto border border-grid bg-surface">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-grid border-b bg-paper">
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  k
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className="whitespace-nowrap px-3 py-2 text-right font-semibold"
                  >
                    {column.label}
                  </th>
                ))}
                <th
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 text-right font-semibold"
                >
                  {errorLabel}
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((row) => {
                const isLast = row === last;
                const isSelected = row.k === selectedK;
                let tone = '';
                if (isSelected) tone = 'bg-accent-soft';
                else if (isLast)
                  tone = converged ? 'bg-ok-soft' : 'bg-bad-soft';
                return (
                  <tr
                    key={row.k}
                    className={`relative border-grid border-b ${tone} ${
                      onSelect && !isSelected ? 'hover:bg-accent-soft/50' : ''
                    }`}
                  >
                    <td className="px-3 py-1.5">
                      {onSelect ? (
                        <button
                          type="button"
                          onClick={() => onSelect(row.k)}
                          aria-pressed={isSelected}
                          aria-label={`Ver la iteración ${row.k}`}
                          className="font-semibold after:absolute after:inset-0"
                        >
                          {row.k}
                        </button>
                      ) : (
                        row.k
                      )}
                    </td>
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className="whitespace-nowrap px-3 py-1.5 text-right"
                      >
                        {formatNumber(row.values[column.key], decimals)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-1.5 text-right">
                      {row.error === null
                        ? '—'
                        : formatNumber(row.error, decimals)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className={converged ? 'bg-ok-soft' : 'bg-bad-soft'}>
                <td
                  colSpan={columns.length + 2}
                  className={`px-3 py-2 font-semibold ${
                    converged ? 'text-ok' : 'text-bad'
                  }`}
                >
                  <span aria-hidden="true">{converged ? '✓ ' : '✕ '}</span>
                  {converged
                    ? `Convergió en ${last.k} iteraciones.`
                    : `No convergió: se detuvo tras ${last.k} iteraciones.`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
