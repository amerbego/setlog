import { useEffect, useState } from 'preact/hooks';

/**
 * Eenvoudige hash-router (#/progress). Werkt op GitHub Pages en als
 * homescreen-app zonder server-configuratie.
 */
export const routes = {
  home: '/',
  train: '/train',
  progress: '/progress',
  analyse: '/analyse',
  exercises: '/exercises',
  templates: '/templates',
  template: '/templates/:id',
  history: '/history',
  session: '/history/:id',
  profile: '/profile',
  /** Oud adres; toont Profiel. */
  settings: '/settings',
  import: '/import',
  restore: '/restore',
  dev: '/dev',
} as const;

export type RoutePath = (typeof routes)[keyof typeof routes];

export function currentPath(): string {
  const raw = location.hash.replace(/^#/, '');
  return raw === '' ? '/' : raw.split('?')[0];
}

export function href(path: string): string {
  return `#${path}`;
}

export function navigate(path: string): void {
  location.hash = path;
}

/** Aantal navigaties binnen de app; > 0 betekent dat terug in de app blijft. */
let inAppSteps = 0;
window.addEventListener('hashchange', () => { inAppSteps += 1; });

/** Terug in de app, of naar fallback als je hier direct binnenkwam. */
export function goBack(fallback: string): void {
  if (inAppSteps > 0) {
    inAppSteps -= 2; // de terugstap zelf telt ook als hashchange
    history.back();
  } else {
    navigate(fallback);
  }
}

/** "/templates/abc" met patroon "/templates/:id" → { id: "abc" } */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => {
      setPath(currentPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}
