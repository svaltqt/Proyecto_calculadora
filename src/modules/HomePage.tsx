import { Tex } from '@/components/Tex';
import { modules } from '@/modules/moduleRegistry';
import { moduleHref } from '@/modules/route';

export function HomePage() {
  return (
    <div className="max-w-5xl">
      <h1 className="font-bold text-3xl leading-tight tracking-tight sm:text-4xl">
        Calculadora de Métodos Numéricos
      </h1>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        Resuelve ejercicios de Análisis Numérico y revisa cada paso: la tabla de
        iteraciones, la verificación del resultado y la gráfica del método.
      </p>

      <h2 id="metodos" className="mt-12 font-semibold text-xl">
        Elige un método
      </h2>
      <ul
        aria-labelledby="metodos"
        className="mt-4 border border-grid bg-surface"
      >
        {modules.map((module) => (
          <li
            key={module.id}
            className="not-first:border-ink/30 not-first:border-t-2"
          >
            <a
              href={moduleHref(module.id)}
              className="group block hover:bg-accent-soft/50"
            >
              <div className="formula graph-paper overflow-x-auto border-grid border-b px-5 py-6 sm:px-6 sm:text-lg">
                <Tex math={module.formula} display />
              </div>
              <div className="max-w-[65ch] px-5 py-4 sm:px-6">
                <h3 className="font-semibold text-accent text-lg">
                  {module.name}
                </h3>
                <p className="mt-1 text-muted">{module.description}</p>
                {module.status === 'coming-soon' && (
                  <p className="mt-2 text-muted text-sm">Próximamente</p>
                )}
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
