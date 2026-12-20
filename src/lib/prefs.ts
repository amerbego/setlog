/**
 * Apparaat-instellingen: staan alleen op dit apparaat (localStorage) en
 * worden niet gesynchroniseerd (CLAUDE.md §6a).
 */
import { config } from '../config';

export type Theme = (typeof config.themes)[number];

export type Prefs = {
  theme: Theme;
  /** Voornaam voor de begroeting op Home; leeg = geen naam. */
  name: string;
  weeklyTarget: number;
  vibrate: boolean;
  /** Demo-modus: aparte database met voorbeelddata. */
  demo: boolean;
};

const KEY = 'setlog-prefs';

const defaults: Prefs = {
  theme: config.defaultTheme,
  name: '',
  weeklyTarget: config.weeklyTarget,
  vibrate: true,
  demo: false,
};

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function getPrefs(): Prefs {
  const raw = storage()?.getItem(KEY);
  if (!raw) return { ...defaults };
  try {
    const p = { ...defaults, ...(JSON.parse(raw) as Partial<Prefs>) };
    if (!(config.themes as readonly string[]).includes(p.theme)) p.theme = defaults.theme;
    return p;
  } catch {
    return { ...defaults };
  }
}

const listeners = new Set<(p: Prefs) => void>();

export function setPrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...getPrefs(), ...patch };
  storage()?.setItem(KEY, JSON.stringify(next));
  applyTheme(next.theme);
  listeners.forEach((l) => l(next));
  return next;
}

export function onPrefs(listener: (p: Prefs) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}
