import { type ClipboardEvent, type KeyboardEvent, useId, useRef } from 'react';
import { Tex } from '@/components/Tex';
import { systemLatex } from '@/core/latex';
import {
  applyPaste,
  type Draft,
  emptyDraft,
  exampleDraft,
  identityDraft,
  parsePastedTable,
  readDraft,
  resizeDraft,
} from '@/core/systemDraft';
import { variableLabel, variableNames } from '@/core/variables';

const SIZES = [2, 3, 4, 5, 6];

const toolbarButton =
  'rounded-md border border-grid bg-surface px-3 py-1.5 font-medium text-sm hover:border-accent';

interface MatrixEditorProps {
  /** n rows of n + 1 cells; the last column is b. */
  cells: Draft;
  onCellsChange: (cells: Draft) => void;
}

function cellCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Editor for Ax = b as an augmented matrix [A | b]. */
export function MatrixEditor({ cells, onCellsChange }: MatrixEditorProps) {
  const n = cells.length;
  const names = variableNames(n);
  const reading = readDraft(cells);
  const inputs = useRef<(HTMLInputElement | null)[][]>([]);
  const sizeId = useId();

  const focusCell = (row: number, col: number) => {
    const input = inputs.current[row]?.[col];
    if (input) {
      input.focus();
      input.select();
    }
  };

  const setCell = (row: number, col: number, text: string) => {
    onCellsChange(
      cells.map((cellsRow, i) =>
        cellsRow.map((cell, j) => (i === row && j === col ? text : cell)),
      ),
    );
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    row: number,
    col: number,
  ) => {
    const input = event.currentTarget;
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0;
    const atEnd =
      input.selectionStart === input.value.length &&
      input.selectionEnd === input.value.length;
    let target: [number, number] | null = null;
    if (event.key === 'Enter') target = [row + (event.shiftKey ? -1 : 1), col];
    else if (event.key === 'ArrowDown') target = [row + 1, col];
    else if (event.key === 'ArrowUp') target = [row - 1, col];
    else if (event.key === 'ArrowLeft' && atStart) target = [row, col - 1];
    else if (event.key === 'ArrowRight' && atEnd) target = [row, col + 1];
    if (!target) return;
    event.preventDefault();
    focusCell(target[0], target[1]);
  };

  const onPaste = (
    event: ClipboardEvent<HTMLInputElement>,
    row: number,
    col: number,
  ) => {
    const block = parsePastedTable(event.clipboardData.getData('text'));
    // A single value is pasted normally into the cell.
    if (block.length <= 1 && (block[0]?.length ?? 0) <= 1) return;
    event.preventDefault();
    onCellsChange(applyPaste(cells, row, col, block));
  };

  const { emptyCount, invalidCount } = reading;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor={sizeId} className="font-medium">
            Tamaño del sistema
          </label>
          <select
            id={sizeId}
            value={n}
            onChange={(event) =>
              onCellsChange(resizeDraft(cells, Number(event.target.value)))
            }
            className="rounded-md border border-grid bg-surface px-2 py-1.5"
          >
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {size}×{size}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onCellsChange(emptyDraft(n))}
            className={toolbarButton}
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={() => onCellsChange(identityDraft(cells))}
            className={toolbarButton}
          >
            Identidad
          </button>
          <button
            type="button"
            onClick={() => onCellsChange(exampleDraft(n))}
            className={toolbarButton}
          >
            Ejemplo
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto pb-1">
        {/* The brackets of [A | b] are drawn next to the body rows only. */}
        <div className="relative inline-block px-3 before:absolute before:top-8 before:bottom-0 before:left-0 before:w-2 before:border-ink before:border-y-2 before:border-l-2 after:absolute after:top-8 after:right-0 after:bottom-0 after:w-2 after:border-ink after:border-y-2 after:border-r-2">
          <table className="border-collapse">
            <caption className="sr-only">
              Matriz aumentada [A | b] de {n}×{n}
            </caption>
            <thead>
              <tr className="h-8">
                {names.map((name) => (
                  <th
                    key={name}
                    scope="col"
                    className="px-1 align-bottom font-normal text-muted text-sm"
                  >
                    {variableLabel(name)}
                  </th>
                ))}
                <th
                  scope="col"
                  className="border-ink/50 border-l-2 px-1 pl-3 align-bottom font-normal text-muted text-sm"
                >
                  b
                </th>
              </tr>
            </thead>
            <tbody>
              {cells.map((row, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, not items
                <tr key={i}>
                  {row.map((cell, j) => {
                    const isB = j === n;
                    const invalid = reading.states[i]?.[j] === 'invalid';
                    return (
                      <td
                        // biome-ignore lint/suspicious/noArrayIndexKey: cells are positions, not items
                        key={j}
                        className={`px-1 py-1 ${isB ? 'border-ink/50 border-l-2 pl-3' : ''}`}
                      >
                        <input
                          ref={(element) => {
                            inputs.current[i] ??= [];
                            inputs.current[i][j] = element;
                          }}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          spellCheck={false}
                          value={cell}
                          onChange={(event) =>
                            setCell(i, j, event.target.value)
                          }
                          onKeyDown={(event) => onKeyDown(event, i, j)}
                          onPaste={(event) => onPaste(event, i, j)}
                          aria-label={
                            isB
                              ? `Fila ${i + 1}, término independiente b`
                              : `Fila ${i + 1}, coeficiente de ${variableLabel(names[j])}`
                          }
                          aria-invalid={invalid}
                          className="w-[4.5rem] rounded-md border border-grid bg-surface px-2 py-1.5 text-right font-mono tabular-nums aria-invalid:border-bad aria-invalid:bg-bad-soft"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p
        aria-live="polite"
        className={`mt-2 min-h-6 text-sm ${invalidCount > 0 ? 'text-bad' : 'text-muted'}`}
      >
        {invalidCount > 0 &&
          `${cellCount(invalidCount, 'celda no es un número (marcada en rojo)', 'celdas no son números (marcadas en rojo)')}. Escribe un número, por ejemplo -2, 0.5 o 0,5.`}
        {invalidCount === 0 &&
          emptyCount > 0 &&
          `Faltan ${cellCount(emptyCount, 'celda', 'celdas')} por llenar.`}
      </p>

      <h3 className="mt-4 font-medium text-muted text-sm">Vista previa</h3>
      <div className="formula mt-1 overflow-x-auto py-1">
        <Tex
          math={systemLatex(
            reading.values.map((row) => row.slice(0, -1)),
            reading.values.map((row) => row.at(-1) ?? null),
            names,
          )}
          display
        />
      </div>
    </div>
  );
}
