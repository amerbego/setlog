import { config } from '../config';
import { normalizeName } from '../logic/train';
import {
  getDb, newId,
  type ActiveWorkout, type Exercise, type Session, type SetEntry, type Syncable, type Template,
} from './schema';

/* ── Synchronisatie-velden ────────────────────────────────── */

/** Markeert een record als gewijzigd: updatedAt = nu, dirty = 1. */
export function stamp<T extends Syncable>(record: T, now = new Date()): T {
  return { ...record, updatedAt: now.toISOString(), dirty: 1 };
}

/** Verwijderd-markering (tombstone). */
export function tombstone<T extends Syncable>(record: T, now = new Date()): T {
  return stamp({ ...record, deleted: true }, now);
}

const alive = <T extends Syncable>(r: T | undefined): r is T => !!r && !r.deleted;
const live = <T extends Syncable>(list: T[]) => list.filter(alive);

/** Bericht voor schermen: de data is van buitenaf gewijzigd (sync, import). */
export const DATA_CHANGED = 'setlog:data-changed';
export function notifyDataChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_CHANGED));
}

/* ── Oefeningen ───────────────────────────────────────────── */

export async function listExercises(): Promise<Exercise[]> {
  const all = live(await (await getDb()).getAll('exercises'));
  return all.sort((a, b) => a.name.localeCompare(b.name, 'nl'));
}

export async function getExercise(id: string): Promise<Exercise | undefined> {
  const e = await (await getDb()).get('exercises', id);
  return alive(e) ? e : undefined;
}

export async function saveExercise(e: Exercise): Promise<void> {
  await (await getDb()).put('exercises', stamp(e));
}

/** Maakt een oefening aan, of geeft de bestaande met dezelfde naam terug. */
export async function createExercise(name: string, muscleGroup?: string): Promise<Exercise> {
  const clean = name.trim();
  const existing = (await listExercises()).find((e) => normalizeName(e.name) === normalizeName(clean));
  if (existing) {
    if (existing.archived) {
      existing.archived = false;
      await saveExercise(existing);
    }
    return existing;
  }
  const e: Exercise = {
    id: newId(),
    name: clean,
    muscleGroup: muscleGroup?.trim() || undefined,
    defaultRestSec: config.defaultRestSec,
    archived: false,
  };
  await saveExercise(e);
  return e;
}

/* ── Trainingen (templates) ───────────────────────────────── */

export async function listTemplates(): Promise<Template[]> {
  const all = live(await (await getDb()).getAll('templates'));
  return all.sort((a, b) => a.order - b.order);
}

export async function getTemplate(id: string): Promise<Template | undefined> {
  const t = await (await getDb()).get('templates', id);
  return alive(t) ? t : undefined;
}

export async function saveTemplate(t: Template): Promise<void> {
  await (await getDb()).put('templates', stamp(t));
}

export async function createTemplate(name: string): Promise<Template> {
  const existing = await listTemplates();
  const t: Template = {
    id: newId(),
    name: name.trim(),
    order: existing.reduce((m, x) => Math.max(m, x.order), -1) + 1,
    items: [],
  };
  await saveTemplate(t);
  return t;
}

export async function deleteTemplate(id: string): Promise<void> {
  const db = await getDb();
  const t = await db.get('templates', id);
  if (t) await db.put('templates', tombstone(t));
}

/** Wisselt de volgorde van twee templates (omhoog/omlaag). */
export async function moveTemplate(id: string, dir: -1 | 1): Promise<void> {
  const all = await listTemplates();
  const i = all.findIndex((t) => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  const a = all[i];
  const b = all[j];
  [a.order, b.order] = [b.order, a.order];
  const db = await getDb();
  const tx = db.transaction('templates', 'readwrite');
  await Promise.all([tx.store.put(stamp(a)), tx.store.put(stamp(b)), tx.done]);
}

/* ── Sessies en sets ──────────────────────────────────────── */

export async function listSessions(): Promise<Session[]> {
  const all = live(await (await getDb()).getAllFromIndex('sessions', 'byStartedAt'));
  return all.reverse(); // nieuwste eerst
}

export async function getSession(id: string): Promise<Session | undefined> {
  const s = await (await getDb()).get('sessions', id);
  return alive(s) ? s : undefined;
}

export async function saveSession(s: Session): Promise<void> {
  await (await getDb()).put('sessions', stamp(s));
}

/** Verwijdert een sessie met al haar sets. */
export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['sessions', 'sets'], 'readwrite');
  const sets = await tx.objectStore('sets').index('bySession').getAll(id);
  const session = await tx.objectStore('sessions').get(id);
  const now = new Date();
  await Promise.all([
    ...sets.filter(alive).map((s) => tx.objectStore('sets').put(tombstone(s, now))),
    ...(session ? [tx.objectStore('sessions').put(tombstone(session, now))] : []),
  ]);
  await tx.done;
}

export async function listSets(): Promise<SetEntry[]> {
  return live(await (await getDb()).getAll('sets'));
}

export async function setsForSession(sessionId: string): Promise<SetEntry[]> {
  const all = live(await (await getDb()).getAllFromIndex('sets', 'bySession', sessionId));
  return all.sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? '') || a.order - b.order);
}

export async function setsForExercise(exerciseId: string): Promise<SetEntry[]> {
  return live(await (await getDb()).getAllFromIndex('sets', 'byExercise', exerciseId));
}

export async function saveSet(s: SetEntry): Promise<void> {
  await (await getDb()).put('sets', stamp(s));
}

export async function deleteSet(id: string): Promise<void> {
  const db = await getDb();
  const s = await db.get('sets', id);
  if (s) await db.put('sets', tombstone(s));
}

/* ── Meta ─────────────────────────────────────────────────── */

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await (await getDb()).get('meta', key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await (await getDb()).put('meta', { key, value });
}

export async function deleteMeta(key: string): Promise<void> {
  await (await getDb()).delete('meta', key);
}

const ACTIVE = 'activeWorkout';
export const getActive = () => getMeta<ActiveWorkout>(ACTIVE);
export const setActive = (a: ActiveWorkout) => setMeta(ACTIVE, a);
export const clearActive = () => deleteMeta(ACTIVE);
