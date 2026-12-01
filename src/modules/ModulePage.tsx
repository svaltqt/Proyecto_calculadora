import { Suspense } from 'react';
import { PageFallback } from '@/components/PageFallback';
import { Tex } from '@/components/Tex';
import { findModule } from '@/modules/moduleRegistry';
import { homeHref } from '@/modules/route';

interface ModulePageProps {
  id: string;
}

export function ModulePage({ id }: ModulePageProps) {
  const module = findModule(id);

  if (!module) {
    return (
      <div className="max-w-[65ch]">
        <h1 className="font-bold text-3xl tracking-tight">
          Esta dirección no corresponde a ningún método
        </h1>
        <p className="mt-3 text-muted">
          No existe un método con el identificador «{id}». Elige uno del menú o
          vuelve al inicio para ver la lista completa.
        </p>
        <p className="mt-6">
          <a href={homeHref} className="font-semibold text-accent underline">
            Ir al inicio
          </a>
        </p>
      </div>
    );
  }

  if (module.status === 'available') {
    const Component = module.component;
    return (
      <Suspense fallback={<PageFallback />}>
        <Component />
      </Suspense>
    );
  }

  return (
    <div className="max-w-5xl">
      <h1 className="font-bold text-3xl tracking-tight">{module.name}</h1>
      <p className="mt-3 max-w-[65ch] text-lg text-muted">
        {module.description}
      </p>
      <div className="formula graph-paper mt-8 overflow-x-auto border border-grid bg-surface px-6 py-8 sm:text-xl">
        <Tex math={module.formula} display />
      </div>
      <p className="mt-8 max-w-[65ch]">
        Este método todavía no está disponible para calcular. Puedes revisar
        otro método en el menú o volver al inicio.
      </p>
      <p className="mt-4">
        <a href={homeHref} className="font-semibold text-accent underline">
          Volver al inicio
        </a>
      </p>
    </div>
  );
}
