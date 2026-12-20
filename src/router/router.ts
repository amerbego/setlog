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
  history: '/history',
  settings: '/settings',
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
