/**
 * Een training loggen: starten, sets opslaan (met rust), timer, afronden.
 * Alle toestand staat in IndexedDB, zodat een lopende training het
 * sluiten van de app overleeft.
 */
import { config } from '../config';
import { restForPrevious, setsOfExercise } from '../logic/train';
import {
  clearActive, deleteSession, deleteSet, getActive, getExercise, getSession, listSessions, saveSession, saveSet,
  setActive, setsForExercise, setsForSession,
} from './repo';
import { newId, type ActiveWorkout, type Session, type SetEntry, type Template } from './schema';

export async function startWorkout(template: Template | null, name: string, now = new Date()): Promise<ActiveWorkout> {
  const running = await getActive();
  if (running) return running;
  const session: Session = {
    id: newId(),
    templateId: template?.id,
    name: template?.name ?? name,
    startedAt: now.toISOString(),
    source: 'app',
  };
  await saveSession(session);
  const active: ActiveWorkout = {
    sessionId: session.id,
    exerciseIds: template ? [...new Set(template.items.map((i) => i.exerciseId))] : [],
    current: 0,
    draft: {},
  };
  await setActive(active);
  return active;
}

/** Slaat een set op, vult de rust van de vorige set en start de timer. */
export async function logSet(
  active: ActiveWorkout,
  exerciseId: string,
  kg: number,
  reps: number,
  now = new Date(),
): Promise<{ active: ActiveWorkout; set: SetEntry }> {
  const nowIso = now.toISOString();
  const sessionSets = await setsForSession(active.sessionId);

  const rest = restForPrevious(sessionSets, exerciseId, active.timer, nowIso);
  if (rest) await saveSet({ ...rest.set, restAfterSec: rest.restAfterSec });

  const own = setsOfExercise(sessionSets, exerciseId);
  const set: SetEntry = {
    id: newId(),
    sessionId: active.sessionId,
    exerciseId,
    order: own.reduce((m, s) => Math.max(m, s.order), 0) + 1,
    kg,
    reps,
    completedAt: nowIso,
  };
  await saveSet(set);

  const exercise = await getExercise(exerciseId);
  const next: ActiveWorkout = {
    ...active,
    draft: { ...active.draft, [exerciseId]: { kg, reps } },
    timer: {
      setId: set.id,
      startedAt: nowIso,
      targetSec: exercise?.defaultRestSec ?? config.defaultRestSec,
    },
  };
  await setActive(next);
  return { active: next, set };
}

/** STOP: rust is voorbij; de tijd tot nu telt als rust van die set. */
export async function stopTimer(active: ActiveWorkout, now = new Date()): Promise<ActiveWorkout> {
  if (!active.timer || active.timer.stoppedAt) return active;
  const next = { ...active, timer: { ...active.timer, stoppedAt: now.toISOString() } };
  await setActive(next);
  return next;
}

/** −15 s / +15 s: past het rustdoel van de lopende timer aan. */
export async function adjustTimer(active: ActiveWorkout, deltaSec: number): Promise<ActiveWorkout> {
  if (!active.timer) return active;
  const targetSec = Math.max(config.timerAdjustSec, active.timer.targetSec + deltaSec);
  const next = { ...active, timer: { ...active.timer, targetSec } };
  await setActive(next);
  return next;
}

export async function updateActive(active: ActiveWorkout): Promise<ActiveWorkout> {
  await setActive(active);
  return active;
}

/** Voegt een oefening toe aan de lopende training en zet hem op het scherm. */
export async function addExerciseToWorkout(active: ActiveWorkout, exerciseId: string): Promise<ActiveWorkout> {
  const i = active.exerciseIds.indexOf(exerciseId);
  const next =
    i >= 0
      ? { ...active, current: i }
      : { ...active, exerciseIds: [...active.exerciseIds, exerciseId], current: active.exerciseIds.length };
  await setActive(next);
  return next;
}

/** KLAAR: sessie afsluiten. Een training zonder sets wordt weggegooid. */
export async function finishWorkout(active: ActiveWorkout, now = new Date()): Promise<void> {
  const sets = await setsForSession(active.sessionId);
  if (sets.length === 0) {
    await deleteSession(active.sessionId);
  } else {
    const session = await getSession(active.sessionId);
    if (session) await saveSession({ ...session, endedAt: now.toISOString() });
  }
  await clearActive();
}

/** Sets van de vorige afgeronde sessie waarin deze oefening voorkwam. */
export async function previousSessionSets(exerciseId: string, excludeSessionId: string): Promise<SetEntry[]> {
  const sets = (await setsForExercise(exerciseId)).filter((s) => s.sessionId !== excludeSessionId);
  if (sets.length === 0) return [];
  const sessions = await listSessions(); // nieuwste eerst
  const withSets = new Set(sets.map((s) => s.sessionId));
  const last = sessions.find((s) => withSets.has(s.id));
  return last ? sets.filter((s) => s.sessionId === last.id) : [];
}

/** Verwijdert een set en nummert de latere sets van die oefening opnieuw. */
export async function removeSet(active: ActiveWorkout, setId: string): Promise<ActiveWorkout> {
  const sets = await setsForSession(active.sessionId);
  const target = sets.find((s) => s.id === setId);
  if (!target) return active;
  await deleteSet(setId);
  for (const s of setsOfExercise(sets, target.exerciseId)) {
    if (s.order > target.order) await saveSet({ ...s, order: s.order - 1 });
  }
  if (active.timer?.setId !== setId) return active;
  const next = { ...active, timer: undefined };
  await setActive(next);
  return next;
}
