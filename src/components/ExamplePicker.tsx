import { useState } from 'react';

export interface Example<T> {
  /** Short name, e.g. "Diagonal dominante". */
  label: string;
  /** What the example teaches, in one sentence. */
  description: string;
  data: T;
}

interface ExamplePickerProps<T> {
  examples: Example<T>[];
  onPick: (data: T) => void;
  title?: string;
}

/** Preloaded examples; each module passes its own. */
export function ExamplePicker<T>({
  examples,
  onPick,
  title = 'Ejemplos',
}: ExamplePickerProps<T>) {
  const [loaded, setLoaded] = useState('');

  return (
    <section aria-label={title}>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 border border-grid bg-surface">
        {examples.map((example) => (
          <li key={example.label} className="border-grid not-first:border-t">
            <button
              type="button"
              onClick={() => {
                onPick(example.data);
                setLoaded(`Ejemplo cargado: ${example.label}.`);
              }}
              className="block w-full px-4 py-3 text-left hover:bg-accent-soft/50"
            >
              <span className="block font-medium text-accent">
                {example.label}
              </span>
              <span className="mt-0.5 block text-muted text-sm">
                {example.description}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-1 min-h-5 text-muted text-sm">
        {loaded}
      </p>
    </section>
  );
}
