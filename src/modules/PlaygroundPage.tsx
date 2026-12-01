import { useState } from 'react';
import { MatrixEditor } from '@/components/MatrixEditor';
import { Tex } from '@/components/Tex';
import { exampleDraft, readDraft } from '@/core/systemDraft';

function matrixLatex(rows: number[][]): string {
  return `\\begin{bmatrix}${rows.map((row) => row.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
}

/** Temporary page to try shared components. Not in the menu; removed in step 11. */
export function PlaygroundPage() {
  const [cells, setCells] = useState(() => exampleDraft(3));
  const { system } = readDraft(cells);

  return (
    <div className="max-w-5xl">
      <h1 className="font-bold text-3xl tracking-tight">Zona de pruebas</h1>
      <p className="mt-3 max-w-[65ch] text-muted">
        Página temporal para probar el editor del sistema. No aparece en el
        menú.
      </p>

      <section className="mt-8">
        <MatrixEditor cells={cells} onCellsChange={setCells} />
      </section>

      <section className="mt-10">
        <h2 className="font-semibold text-lg">Sistema leído</h2>
        {system ? (
          <div className="mt-2 overflow-x-auto">
            <Tex
              math={`A = ${matrixLatex(system.A)},\\quad b = ${matrixLatex(system.b.map((value) => [value]))}`}
              display
            />
          </div>
        ) : (
          <p className="mt-2 text-muted">
            El sistema todavía no está completo.
          </p>
        )}
      </section>
    </div>
  );
}
