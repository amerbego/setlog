import { mergeData, makeBackup, type Backup, type BackupData } from '../logic/backup';
import { clearActive, getMeta, setMeta } from './repo';
import { DB_VERSION, getDb } from './schema';

const STORES = ['exercises', 'templates', 'sessions', 'sets'] as const;

export async function readAll(): Promise<BackupData> {
  const db = await getDb();
  const [exercises, templates, sessions, sets] = await Promise.all(STORES.map((s) => db.getAll(s)));
  return { exercises, templates, sessions, sets } as BackupData;
}

export async function createBackup(now = new Date()): Promise<Backup> {
  return makeBackup(await readAll(), DB_VERSION, now);
}

/** Schrijft data; bij replace eerst alles leeg (ook een lopende training). */
async function writeAll(data: BackupData, replace: boolean): Promise<void> {
  const db = await getDb();
  const tx = db.transaction([...STORES], 'readwrite');
  for (const s of STORES) {
    const store = tx.objectStore(s);
    if (replace) await store.clear();
    for (const item of data[s]) await (store as unknown as { put: (v: unknown) => Promise<unknown> }).put(item);
  }
  await tx.done;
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
  await writeAll({ exercises: [], templates: [], sessions: [], sets: [] }, true);
  await setMeta('lastBackupAt', undefined);
}

export const getLastBackupAt = () => getMeta<string>('lastBackupAt');
export const setLastBackupAt = (iso: string) => setMeta('lastBackupAt', iso);
