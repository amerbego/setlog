import { mergeData, makeBackup, type Backup, type BackupData } from '../logic/backup';
import { clearActive, getMeta, notifyDataChanged, setMeta, stamp, tombstone } from './repo';
import { DB_VERSION, getDb } from './schema';

const STORES = ['exercises', 'templates', 'sessions', 'sets'] as const;

/** Alle levende records, zonder sync-administratie (voor back-ups). */
export async function readAll(): Promise<BackupData> {
  const db = await getDb();
  const [exercises, templates, sessions, sets] = await Promise.all(STORES.map((s) => db.getAll(s)));
  const clean = <T extends { deleted?: boolean; dirty?: 1 }>(list: T[]) =>
    list.filter((r) => !r.deleted).map(({ dirty: _d, deleted: _x, ...r }) => r as T);
  return {
    exercises: clean(exercises), templates: clean(templates), sessions: clean(sessions), sets: clean(sets),
  } as BackupData;
}

export async function createBackup(now = new Date()): Promise<Backup> {
  return makeBackup(await readAll(), DB_VERSION, now);
}

/**
 * Schrijft data. Bij replace worden eerst alle bestaande records als
 * verwijderd gemarkeerd (zodat het wissen ook synchroniseert).
 */
async function writeAll(data: BackupData, replace: boolean): Promise<void> {
  const db = await getDb();
  const tx = db.transaction([...STORES], 'readwrite');
  const now = new Date();
  for (const s of STORES) {
    const store = tx.objectStore(s) as unknown as {
      getAll: () => Promise<{ id: string; deleted?: boolean }[]>;
      put: (v: unknown) => Promise<unknown>;
    };
    const incoming = new Set(data[s].map((r) => r.id));
    if (replace) {
      for (const r of await store.getAll()) {
        if (!r.deleted && !incoming.has(r.id)) await store.put(tombstone(r, now));
      }
    }
    for (const item of data[s]) await store.put(stamp({ ...item, deleted: false }, now));
  }
  await tx.done;
  notifyDataChanged();
}

export async function restoreBackup(backup: Backup, mode: 'merge' | 'replace'): Promise<void> {
  if (mode === 'replace') {
    await clearActive();
    await writeAll(backup.data, true);
  } else {
    await writeAll(mergeData(await readAll(), backup.data), false);
  }
}

/** Alles wissen: alle trainingsdata en de lopende training. */
export async function wipeAll(): Promise<void> {
  await clearActive();
  // Als verwijderd markeren (niet echt weggooien), zodat het wissen ook synchroniseert.
  await writeAll({ exercises: [], templates: [], sessions: [], sets: [] }, true);
  await setMeta('lastBackupAt', undefined);
}

export const getLastBackupAt = () => getMeta<string>('lastBackupAt');
export const setLastBackupAt = (iso: string) => setMeta('lastBackupAt', iso);
