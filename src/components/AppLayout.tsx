import { type ReactNode, useEffect, useState } from 'react';
import { modules } from '@/modules/moduleRegistry';
import { homeHref, moduleHref, type Route } from '@/modules/route';

interface AppLayoutProps {
  route: Route;
  children: ReactNode;
}

export function AppLayout({ route, children }: AppLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu after navigating and move to the top of the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on every route change
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="min-h-svh md:grid md:grid-cols-[16rem_1fr]">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Ir al contenido
      </a>

      <header className="sticky top-0 z-30 flex items-center justify-between border-grid border-b bg-paper px-4 py-3 md:hidden">
        <Brand />
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="menu-principal"
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-md border border-grid px-3 py-1.5 font-medium text-sm"
        >
          {menuOpen ? 'Cerrar' : 'Menú'}
        </button>
      </header>

      {menuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-ink/30 md:hidden"
        />
      )}

      <aside
        id="menu-principal"
        className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] overflow-y-auto border-grid border-r bg-paper px-4 py-5 transition-transform motion-reduce:transition-none md:sticky md:top-0 md:z-auto md:h-svh md:w-auto md:max-w-none md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="hidden px-2 md:block">
          <Brand />
        </div>
        <nav aria-label="Principal" className="mt-2 md:mt-8">
          <ul className="space-y-0.5">
            <li>
              <NavLink href={homeHref} current={route.kind === 'home'}>
                Inicio
              </NavLink>
            </li>
          </ul>
          <h2 className="mt-6 mb-1 px-2 font-semibold text-muted text-sm">
            Métodos
          </h2>
          <ul className="space-y-0.5">
            {modules.map((module) => (
              <li key={module.id}>
                <NavLink
                  href={moduleHref(module.id)}
                  current={route.kind === 'module' && route.id === module.id}
                >
                  <span className="block">{module.name}</span>
                  {module.status === 'coming-soon' && (
                    <span className="block font-normal text-muted text-xs">
                      Próximamente
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main
        id="contenido"
        className="min-w-0 px-4 py-8 sm:px-8 md:px-12 md:py-12"
      >
        {children}
      </main>
    </div>
  );
}

function Brand() {
  return (
    <a href={homeHref} className="block leading-tight">
      <span className="block font-bold text-lg">Métodos numéricos</span>
      <span className="block text-muted text-sm">
        Calculadora de Análisis Numérico
      </span>
    </a>
  );
}

interface NavLinkProps {
  href: string;
  current: boolean;
  children: ReactNode;
}

function NavLink({ href, current, children }: NavLinkProps) {
  return (
    <a
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`block rounded-md px-2 py-1.5 ${
        current
          ? 'bg-accent-soft font-semibold text-accent'
          : 'hover:bg-accent-soft/60'
      }`}
    >
      {children}
    </a>
  );
}
