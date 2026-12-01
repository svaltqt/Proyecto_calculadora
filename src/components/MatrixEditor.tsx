import {
  type ClipboardEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { Tex } from '@/components/Tex';
import { systemLatex } from '@/core/latex';
import {
  parseLinearSystem,
  systemToEquations,
} from '@/core/parsers/linearSystem';
import {
  applyPaste,
  type Draft,
  draftFromSystem,
  emptyDraft,
  exampleDraft,
  identityDraft,
  parsePastedTable,
  readDraft,
  resizeDraft,
} from '@/core/systemDraft';
import {
  describeVariables,
  variableLabel,
  variableNames,
} from '@/core/variables';

type Mode = 'grid' | 'equations';

const sameDraft = (a: Draft, b: Draft) =>
  a.length === b.length &&
  a.every((row, i) => row.join('\t') === b[i].join('\t'));

/**
 * Text for the equations mode: the system when the grid is complete, ''
 * when it is empty, and null (keep what the user typed) otherwise.
 */
function textFromCells(cells: Draft): string | null {
  const { system } = readDraft(cells);
  if (system) return systemToEquations(system);
  return cells.every((row) => row.every((cell) => cell.trim() === ''))
    ? ''
    : null;
}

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
  const equationsId = useId();
  const [mode, setMode] = useState<Mode>('grid');
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const parsed = mode === 'equations' ? parseLinearSystem(text, n) : null;

  // Follow changes to the grid made outside the text (toolbar, size, a
  // parent picking an example) without overwriting what the user is typing.
  // Adjusted during render, not in an effect, so the text never lags a frame.
  const [syncedCells, setSyncedCells] = useState(cells);
  if (cells !== syncedCells) {
    setSyncedCells(cells);
    const current = parseLinearSystem(text, n);
    const typed =
      current.ok && sameDraft(draftFromSystem(current.system), cells);
    if (mode === 'equations' && !typed) {
      const next = textFromCells(cells);
      if (next !== null) setText(next);
    }
  }

  const changeMode = (next: Mode) => {
    if (next === mode) return;
    if (next === 'equations') {
      const fromCells = textFromCells(cells);
      setText(fromCells ?? '');
      setNotice(
        fromCells === null
          ? 'La cuadrícula tiene celdas vacías o inválidas, así que el texto empieza vacío.'
          : '',
      );
    } else {
      setNotice(
        parsed && !parsed.ok
          ? 'Las ecuaciones tenían errores: la cuadrícula muestra el último sistema válido.'
          : '',
      );
    }
    setMode(next);
  };

  const onTextChange = (value: string) => {
    setText(value);
    setNotice('');
    const result = parseLinearSystem(value, n);
    if (result.ok) onCellsChange(draftFromSystem(result.system));
  };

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
  const modeButton = (active: boolean) =>
    `px-3 py-1.5 font-medium text-sm ${active ? 'bg-accent-soft text-accent' : 'bg-surface hover:bg-accent-soft/50'}`;

  return (
    <div>
      <fieldset className="mb-4 flex flex-wrap items-center gap-3">
        <legend className="float-left mr-1 font-medium">Escribir como</legend>
        <div className="inline-flex overflow-hidden rounded-md border border-grid">
          <button
            type="button"
            aria-pressed={mode === 'grid'}
            onClick={() => changeMode('grid')}
            className={modeButton(mode === 'grid')}
          >
            Cuadrícula
          </button>
          <button
            type="button"
            aria-pressed={mode === 'equations'}
            onClick={() => changeMode('equations')}
            className={`border-grid border-l ${modeButton(mode === 'equations')}`}
          >
            Ecuaciones
          </button>
        </div>
      </fieldset>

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

      {mode === 'equations' && parsed ? (
        <div className="mt-4">
          <label htmlFor={equationsId} className="font-medium">
            Ecuaciones
          </label>
          <p id={`${equationsId}-ayuda`} className="text-muted text-sm">
            Una ecuación por línea, con las variables {describeVariables(names)}
            . Puedes escribir 2x, -y, 1/2 x y pasar términos al otro lado del
            «=».
          </p>
          <textarea
            id={equationsId}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            rows={n + 1}
            spellCheck={false}
            autoComplete="off"
            placeholder={systemToEquations(
              readDraft(exampleDraft(n)).system ?? { A: [], b: [] },
            )}
            aria-invalid={!parsed.ok && text.trim() !== ''}
            aria-describedby={`${equationsId}-ayuda ${equationsId}-errores`}
            className="mt-2 block w-full max-w-xl rounded-md border border-grid bg-surface px-3 py-2 font-mono leading-relaxed aria-invalid:border-bad"
          />
          <div
            id={`${equationsId}-errores`}
            aria-live="polite"
            className="mt-2 min-h-6 text-sm"
          >
            {!parsed.ok && text.trim() !== '' && (
              <ul className="space-y-0.5 text-bad">
                {parsed.errors.map((error) => (
                  <li key={`${error.line ?? 'total'}-${error.message}`}>
                    {error.line === undefined
                      ? error.message
                      : `Línea ${error.line}: ${error.message}`}
                  </li>
                ))}
              </ul>
            )}
            {!parsed.ok && text.trim() !== '' && (
              <p className="mt-1 text-muted">
                Mientras haya errores, la cuadrícula conserva el último sistema
                válido.
              </p>
            )}
            {notice && <p className="text-muted">{notice}</p>}
          </div>
        </div>
      ) : (
        <>
          {notice && <p className="mt-4 text-muted text-sm">{notice}</p>}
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
        </>
      )}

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
