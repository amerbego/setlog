/**
 * Back-up als één JSON-bestand (CLAUDE.md §6). Pure functies.
 */
import type { Exercise, Session, SetEntry, Template } from '../db/schema';

export const BACKUP_APP = 'setlog';
/** Verhoog bij een wijziging in het formaat en vang oude versies op in parseBackup. */
export const BACKUP_VERSION = 1;

export type BackupData = {
  exercises: Exercise[];
  templates: Template[];
  sessions: Session[];
  sets: SetEntry[];
};

export type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  dbVersion: number;
  exportedAt: string;
  data: BackupData;
};

export function makeBackup(data: BackupData, dbVersion: number, now = new Date()): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, dbVersion, exportedAt: now.toISOString(), data };
}

/** setlog-backup-2026-12-20.json (lokale datum) */
export function backupFileName(now = new Date()): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `setlog-backup-${d}.json`;
}

export type BackupError = 'notJson' | 'notSetlog' | 'tooNew' | 'invalid';

/** Leest en controleert een back-up. */
export function parseBackup(text: string): { ok: true; backup: Backup } | { ok: false; error: BackupError } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  const b = raw as Partial<Backup>;
  if (!b || typeof b !== 'object' || b.app !== BACKUP_APP) return { ok: false, error: 'notSetlog' };
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) return { ok: false, error: 'tooNew' };
  const d = b.data as Partial<BackupData> | undefined;
  const lists = ['exercises', 'templates', 'sessions', 'sets'] as const;
  if (!d || lists.some((k) => !Array.isArray(d[k]))) return { ok: false, error: 'invalid' };
  if (lists.some((k) => (d[k] as { id?: unknown }[]).some((x) => !x || typeof x.id !== 'string'))) {
    return { ok: false, error: 'invalid' };
  }
  return { ok: true, backup: b as Backup };
}

export function summarize(data: BackupData) {
  return {
    exercises: data.exercises.length,
    templates: data.templates.length,
    sessions: data.sessions.length,
    sets: data.sets.length,
  };
}

/**
 * Samenvoegen: records uit de back-up die nog niet bestaan (op id) worden
 * toegevoegd; bestaande records blijven zoals ze zijn.
 */
export function mergeData(current: BackupData, incoming: BackupData): BackupData {
  const add = <T extends { id: string }>(a: T[], b: T[]) => {
    const ids = new Set(a.map((x) => x.id));
    return [...a, ...b.filter((x) => !ids.has(x.id))];
  };
  return {
    exercises: add(current.exercises, incoming.exercises),
    templates: add(current.templates, incoming.templates),
    sessions: add(current.sessions, incoming.sessions),
    sets: add(current.sets, incoming.sets),
  };
}

/**
 * Melding op Home: alleen als er data is en de laatste back-up ouder is
 * dan `days` dagen (of er nooit een was). Geeft het aantal dagen terug,
 * null voor "nooit", of false voor geen melding.
 */
export function backupReminder(lastBackupAt: string | undefined, hasData: boolean, now: Date, days: number): number | null | false {
  if (!hasData) return false;
  if (!lastBackupAt) return null;
  const age = Math.floor((now.getTime() - new Date(lastBackupAt).getTime()) / 86_400_000);
  return age > days ? age : false;
}
