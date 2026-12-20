import { config } from '../config';
import { normalizeName } from '../logic/train';
import {
  getDb, newId,
  type ActiveWorkout, type Exercise, type Session, type SetEntry, type Template,
} from './schema';

/* ── Oefeningen ───────────────────────────────────────────── */

export async function listExercises(): Promise<Exercise[]> {
  const all = await (await getDb()).getAll('exercises');
  return all.sort((a, b) => a.name.localeCompare(b.name, 'nl'));
}

export async function getExercise(id: string): Promise<Exercise | undefined> {
  return (await getDb()).get('exercises', id);
}

export async function saveExercise(e: Exercise): Promise<void> {
  await (await getDb()).put('exercises', e);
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
  const all = await (await getDb()).getAll('templates');
  return all.sort((a, b) => a.order - b.order);
}

export async function getTemplate(id: string): Promise<Template | undefined> {
  return (await getDb()).get('templates', id);
}

export async function saveTemplate(t: Template): Promise<void> {
  await (await getDb()).put('templates', t);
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
  await (await getDb()).delete('templates', id);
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
  await Promise.all([tx.store.put(a), tx.store.put(b), tx.done]);
}

/* ── Sessies en sets ──────────────────────────────────────── */

export async function listSessions(): Promise<Session[]> {
  const all = await (await getDb()).getAllFromIndex('sessions', 'byStartedAt');
  return all.reverse(); // nieuwste eerst
}

export async function getSession(id: string): Promise<Session | undefined> {
  return (await getDb()).get('sessions', id);
}

export async function saveSession(s: Session): Promise<void> {
  await (await getDb()).put('sessions', s);
}

/** Verwijdert een sessie met al haar sets. */
export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['sessions', 'sets'], 'readwrite');
  const setKeys = await tx.objectStore('sets').index('bySession').getAllKeys(id);
  await Promise.all([
    ...setKeys.map((k) => tx.objectStore('sets').delete(k)),
    tx.objectStore('sessions').delete(id),
  ]);
  await tx.done;
}

export async function listSets(): Promise<SetEntry[]> {
  return (await getDb()).getAll('sets');
}

export async function setsForSession(sessionId: string): Promise<SetEntry[]> {
  const all = await (await getDb()).getAllFromIndex('sets', 'bySession', sessionId);
  return all.sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? '') || a.order - b.order);
}

export async function setsForExercise(exerciseId: string): Promise<SetEntry[]> {
  return (await getDb()).getAllFromIndex('sets', 'byExercise', exerciseId);
}

export async function saveSet(s: SetEntry): Promise<void> {
  await (await getDb()).put('sets', s);
}

export async function deleteSet(id: string): Promise<void> {
  await (await getDb()).delete('sets', id);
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
