import type { ImportPlan } from '../logic/import';
import { normalizeName } from '../logic/train';
import { config } from '../config';
import { stamp } from './repo';
import { getDb, newId, type Exercise, type Session, type SetEntry } from './schema';

/** Alle import-hashes die al in de database staan. */
export async function existingImportHashes(): Promise<Set<string>> {
  const sets = await (await getDb()).getAllFromIndex('sets', 'byImportHash');
  return new Set(sets.filter((s) => !s.deleted).map((s) => s.importHash!));
}

/** Voert een importplan uit in één transactie. Geeft het aantal nieuwe sets terug. */
export async function applyImport(plan: ImportPlan): Promise<{ sets: number; sessions: number; exercises: number }> {
  const db = await getDb();
  const tx = db.transaction(['exercises', 'sessions', 'sets'], 'readwrite');
  const exStore = tx.objectStore('exercises');
  const sessionStore = tx.objectStore('sessions');
  const setStore = tx.objectStore('sets');

  // Oefeningen: bestaande hergebruiken, nieuwe één keer aanmaken.
  const all = (await exStore.getAll()).filter((e) => !e.deleted);
  const byNorm = new Map(all.map((e) => [normalizeName(e.name), e]));
  const idFor = new Map<string, string>(); // sleutel uit het bestand → exercise id
  let newExercises = 0;
  for (const m of plan.exercises) {
    let ex: Exercise | undefined = m.existingId ? all.find((e) => e.id === m.existingId) : byNorm.get(normalizeName(m.targetName));
    if (!ex) {
      if (!plan.rows.some((r) => normalizeName(r.exercise) === m.key)) continue;
      ex = { id: newId(), name: m.targetName, defaultRestSec: config.defaultRestSec, archived: false };
      await exStore.put(stamp(ex));
      byNorm.set(normalizeName(ex.name), ex);
      newExercises += 1;
    }
    idFor.set(m.key, ex.id);
  }

  let sets = 0;
  let sessions = 0;
  for (const ps of plan.sessions) {
    const sessionId = ps.existingId ?? newId();
    if (!ps.existingId) {
      const session: Session = {
        id: sessionId,
        name: ps.name,
        startedAt: ps.startedAt,
        endedAt: ps.startedAt,
        source: 'import',
        ...(ps.timeUnknown ? { timeUnknown: true } : {}),
      };
      await sessionStore.put(stamp(session));
      sessions += 1;
    }
    for (const r of ps.rows) {
      const set: SetEntry = {
        id: newId(),
        sessionId,
        exerciseId: idFor.get(normalizeName(r.exercise))!,
        order: r.set,
        kg: r.kg,
        reps: r.reps,
        ...(r.restSec != null ? { restAfterSec: r.restSec } : {}),
        ...(r.note ? { note: r.note } : {}),
        importHash: r.hash,
      };
      await setStore.put(stamp(set));
      sets += 1;
    }
  }
  await tx.done;
  return { sets, sessions, exercises: newExercises };
}
