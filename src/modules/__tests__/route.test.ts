import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { modules } from '@/modules/moduleRegistry';
import { moduleHref, parseHash } from '@/modules/route';

describe('parseHash', () => {
  it('treats an empty hash as home', () => {
    expect(parseHash('')).toEqual({ kind: 'home' });
    expect(parseHash('#')).toEqual({ kind: 'home' });
    expect(parseHash('#/')).toEqual({ kind: 'home' });
  });

  it('reads the module id', () => {
    expect(parseHash('#/lu')).toEqual({ kind: 'module', id: 'lu' });
    expect(parseHash('#/jacobi/')).toEqual({ kind: 'module', id: 'jacobi' });
  });

  it('keeps a malformed escape instead of throwing', () => {
    expect(parseHash('#/%E0%A4%A')).toEqual({ kind: 'module', id: '%E0%A4%A' });
  });

  it('round-trips moduleHref for any id', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter((id) => id.trim() === id),
        (id) => {
          fc.pre(!id.startsWith('/') && !id.endsWith('/'));
          expect(parseHash(moduleHref(id))).toEqual({ kind: 'module', id });
        },
      ),
    );
  });
});

describe('moduleRegistry', () => {
  it('registers the four methods with unique ids', () => {
    const ids = modules.map((module) => module.id);
    expect(ids).toEqual(['lu', 'jacobi', 'gauss-seidel', 'newton']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every coming-soon module no component', () => {
    for (const module of modules) {
      if (module.status === 'coming-soon') {
        expect(module.component).toBeUndefined();
      }
    }
  });

  it.each(['lu', 'jacobi'])('makes %s available with its page', (id) => {
    const entry = modules.find((module) => module.id === id);
    expect(entry?.status).toBe('available');
    expect(entry?.component).toBeDefined();
  });
});
