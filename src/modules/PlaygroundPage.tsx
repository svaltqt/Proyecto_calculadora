import { useState } from 'react';
import { type Example, ExamplePicker } from '@/components/ExamplePicker';
import { MatrixEditor } from '@/components/MatrixEditor';
import { Tex } from '@/components/Tex';
import { draftFromSystem, exampleDraft, readDraft } from '@/core/systemDraft';
import type { LinearSystem } from '@/core/types';

function matrixLatex(rows: number[][]): string {
  return `\\begin{bmatrix}${rows.map((row) => row.join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
}

/** Sample data to try the picker; each module will bring its own examples. */
const EXAMPLES: Example<LinearSystem>[] = [
  {
    label: 'Diagonal dominante',
    description:
      'Cada |aᵢᵢ| supera la suma del resto de su fila: los métodos iterativos convergen.',
    data: {
      A: [
        [10, -1, 2],
        [-1, 11, -1],
        [2, -1, 10],
      ],
      b: [6, 25, -11],
    },
  },
  {
    label: 'No dominante',
    description:
      'La diagonal es pequeña frente al resto de la fila: Jacobi puede diverger.',
    data: {
      A: [
        [1, 2, -2],
        [1, 1, 1],
        [2, 2, 1],
      ],
      b: [7, 2, 5],
    },
  },
  {
    label: 'Singular',
    description:
      'La segunda fila es el doble de la primera: el sistema no tiene solución única.',
    data: {
      A: [
        [1, 2, 3],
        [2, 4, 6],
        [1, 1, 1],
      ],
      b: [6, 12, 3],
    },
  },
];

/** Temporary page to try shared components. Not in the menu; removed in step 11. */
export function PlaygroundPage() {
  const [cells, setCells] = useState(() => exampleDraft(3));
  const { system } = readDraft(cells);

  return (
    <div className="max-w-5xl">
      <h1 className="font-bold text-3xl tracking-tight">Zona de pruebas</h1>
      <p className="mt-3 max-w-[65ch] text-muted">
        Página temporal para probar el editor del sistema y los ejemplos. No
        aparece en el menú.
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section>
          <MatrixEditor cells={cells} onCellsChange={setCells} />
        </section>
        <ExamplePicker
          examples={EXAMPLES}
          onPick={(data) => setCells(draftFromSystem(data))}
        />
      </div>

      <section className="mt-10">
        <h2 className="font-semibold text-lg">Sistema leído</h2>
        {system ? (
          <div className="formula mt-2 overflow-x-auto">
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
