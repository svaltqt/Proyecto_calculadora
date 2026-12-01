export type Route = { kind: 'home' } | { kind: 'module'; id: string };

/** Turns '#/lu' into { kind: 'module', id: 'lu' }; '', '#' and '#/' are home. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+|\/+$/g, '');
  if (path === '') return { kind: 'home' };
  try {
    return { kind: 'module', id: decodeURIComponent(path) };
  } catch {
    return { kind: 'module', id: path };
  }
}

export function moduleHref(id: string): string {
  return `#/${encodeURIComponent(id)}`;
}

export const homeHref = '#/';
