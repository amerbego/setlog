/** Geschat 1RM (Epley) en afgeleiden. CLAUDE.md §4. */
import { config } from '../config';
import type { Session, SetEntry } from '../db/schema';

/** Epley: kg × (1 + reps / 30). Alleen 1–12 reps tellen; anders null. */
export function e1rm(kg: number, reps: number): number | null {
  if (reps < config.e1rmMinReps || reps > config.e1rmMaxReps || kg <= 0) return null;
  return kg * (1 + reps / 30);
}

export type E1rmPoint = { sessionId: string; date: string; e1rm: number; kg: number; reps: number };

/** Per sessie de hoogste e1RM van deze oefening, oplopend in tijd. */
export function e1rmSeries(sessions: Session[], sets: SetEntry[], exerciseId: string): E1rmPoint[] {
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const best = new Map<string, E1rmPoint>();
  for (const s of sets) {
    if (s.exerciseId !== exerciseId) continue;
    const session = byId.get(s.sessionId);
    if (!session) continue;
    const v = e1rm(s.kg, s.reps);
    if (v == null) continue;
    const cur = best.get(s.sessionId);
    if (!cur || v > cur.e1rm) best.set(s.sessionId, { sessionId: s.sessionId, date: session.startedAt, e1rm: v, kg: s.kg, reps: s.reps });
  }
  return [...best.values()].sort((a, b) => a.date.localeCompare(b.date));
}
