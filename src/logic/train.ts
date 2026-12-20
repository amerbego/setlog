/**
 * Pure rekenregels voor het loggen van een training.
 * Geen opslag, geen UI: data in, resultaat uit.
 */
import { config } from '../config';
import type { ActiveWorkout, Exercise, Session, SetEntry, Template } from '../db/schema';

const toMs = (iso: string) => new Date(iso).getTime();

/** "Bench Press " → "benchpress": voor het vergelijken van namen. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '');
}

/** Sets van één oefening, op setnummer. */
export function setsOfExercise(sets: SetEntry[], exerciseId: string): SetEntry[] {
  return sets.filter((s) => s.exerciseId === exerciseId).sort((a, b) => a.order - b.order);
}

/** Setnummer voor de volgende set van deze oefening in deze sessie. */
export function nextOrder(sessionSets: SetEntry[], exerciseId: string): number {
  return setsOfExercise(sessionSets, exerciseId).reduce((m, s) => Math.max(m, s.order), 0) + 1;
}

/**
 * Rust na de vorige set van dezelfde oefening, op het moment dat de
 * volgende set wordt opgeslagen. De timer start bij opslaan en stopt bij
 * STOP of bij het opslaan van de volgende set.
 * Geeft de set terug die de rust krijgt, of null.
 */
export function restForPrevious(
  sessionSets: SetEntry[],
  exerciseId: string,
  timer: ActiveWorkout['timer'],
  nowIso: string,
): { set: SetEntry; restAfterSec: number } | null {
  const prev = setsOfExercise(sessionSets, exerciseId).at(-1);
  if (!prev || prev.restAfterSec != null || !prev.completedAt) return null;
  const end = timer && timer.setId === prev.id && timer.stoppedAt ? timer.stoppedAt : nowIso;
  const sec = Math.round((toMs(end) - toMs(prev.completedAt)) / 1000);
  return { set: prev, restAfterSec: Math.max(0, sec) };
}

/** Stand van de rusttimer op dit moment. */
export function timerState(timer: ActiveWorkout['timer'], nowMs: number) {
  if (!timer) return null;
  const end = timer.stoppedAt ? toMs(timer.stoppedAt) : nowMs;
  const elapsedSec = Math.max(0, (end - toMs(timer.startedAt)) / 1000);
  const remainingSec = Math.max(0, timer.targetSec - elapsedSec);
  return {
    elapsedSec,
    remainingSec,
    targetSec: timer.targetSec,
    running: !timer.stoppedAt,
    done: remainingSec <= 0,
  };
}

/** Vooraf ingevulde kilo's en reps voor de steppers. */
export function prefill(
  exerciseId: string,
  sessionSets: SetEntry[],
  previousSessionSets: SetEntry[],
  draft: ActiveWorkout['draft'],
  targetReps?: number,
): { kg: number; reps: number } {
  if (draft[exerciseId]) return draft[exerciseId];
  const last = setsOfExercise(sessionSets, exerciseId).at(-1);
  if (last) return { kg: last.kg, reps: last.reps };
  const first = setsOfExercise(previousSessionSets, exerciseId)[0];
  if (first) return { kg: first.kg, reps: first.reps };
  return { kg: config.defaultKg, reps: targetReps ?? config.defaultReps };
}

/** "Vorige keer 80 × 8 · 8 · 7 · 6": gewicht van de zwaarste set, reps van alle sets. */
export function previousSummary(previousSessionSets: SetEntry[], exerciseId: string) {
  const sets = setsOfExercise(previousSessionSets, exerciseId);
  if (sets.length === 0) return null;
  return { kg: Math.max(...sets.map((s) => s.kg)), reps: sets.map((s) => s.reps) };
}

/** Volgende training uit het schema: de template na die van de laatste sessie. */
export function nextTemplate(templates: Template[], sessions: Session[]): Template | null {
  const sorted = [...templates].sort((a, b) => a.order - b.order);
  if (sorted.length === 0) return null;
  const lastWithTemplate = [...sessions]
    .filter((s) => s.templateId && s.endedAt)
    .sort((a, b) => toMs(b.startedAt) - toMs(a.startedAt))[0];
  if (!lastWithTemplate) return sorted[0];
  const i = sorted.findIndex((t) => t.id === lastWithTemplate.templateId);
  return sorted[(i + 1) % sorted.length];
}

/** Geschatte duur van een training in minuten, afgerond op 5. */
export function estimateMinutes(template: Template, exercises: Exercise[]): number {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const sec = template.items.reduce((sum, item) => {
    const rest = byId.get(item.exerciseId)?.defaultRestSec ?? config.defaultRestSec;
    return sum + item.targetSets * (config.setWorkSec + rest);
  }, 0);
  return Math.round(sec / 60 / 5) * 5;
}

/** Maandag 00:00 van de week van deze datum (lokale tijd). */
export function weekStart(d: Date): Date {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function inWeek(iso: string, now: Date): boolean {
  const t = toMs(iso);
  const start = weekStart(now).getTime();
  const end = new Date(weekStart(now)).setDate(weekStart(now).getDate() + 7);
  return t >= start && t < end;
}

/** Volume (kg × reps) van alle sets in sessies van deze week. */
export function weekVolume(sessions: Session[], sets: SetEntry[], now: Date): number {
  const ids = new Set(sessions.filter((s) => inWeek(s.startedAt, now)).map((s) => s.id));
  return sets.filter((s) => ids.has(s.sessionId)).reduce((sum, s) => sum + s.kg * s.reps, 0);
}

/** Per dag van deze week (ma–zo): getraind en/of vandaag. Alleen sessies met sets tellen. */
export function weekDays(sessions: Session[], sets: SetEntry[], now: Date) {
  const withSets = new Set(sets.map((s) => s.sessionId));
  const trained = new Set(
    sessions
      .filter((s) => withSets.has(s.id) && inWeek(s.startedAt, now))
      .map((s) => (new Date(s.startedAt).getDay() + 6) % 7),
  );
  const today = (now.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => ({ trained: trained.has(i), today: i === today }));
}

/** Volume van een lijst sets. */
export function volume(sets: SetEntry[]): number {
  return sets.reduce((sum, s) => sum + s.kg * s.reps, 0);
}
