/**
 * Progressie: kracht, volume, frequentie en inzichten. Pure functies:
 * data in, resultaat uit. CLAUDE.md §4 en fase 5.
 */
import type { Exercise, Session, SetEntry } from '../db/schema';
import { e1rmSeries, type E1rmPoint } from './e1rm';
import { weekStart } from './train';

const DAY = 86_400_000;
const WEEK = 7 * DAY;

export type Range = 'm1' | 'm3' | 'm6' | 'y1' | 'all';
const RANGE_DAYS: Record<Exclude<Range, 'all'>, number> = { m1: 31, m3: 92, m6: 183, y1: 366 };

/** Alleen afgeronde sessies met sets tellen mee. */
export function completedSessions(sessions: Session[], sets: SetEntry[]): Session[] {
  const withSets = new Set(sets.map((s) => s.sessionId));
  return sessions.filter((s) => withSets.has(s.id) && (s.endedAt || s.source === 'import'));
}

export function rangeStart(range: Range, now: Date): Date | null {
  return range === 'all' ? null : new Date(now.getTime() - RANGE_DAYS[range] * DAY);
}

export type Strength = {
  points: E1rmPoint[];
  /** Laatste e1RM in de periode. */
  current: number | null;
  /** Verschil laatste − eerste in de periode (kg). */
  change: number | null;
  /** Beste e1RM ooit, met datum. */
  record: E1rmPoint | null;
  heaviest: { kg: number; reps: number } | null;
  mostReps: { kg: number; reps: number } | null;
};

export function strength(sessions: Session[], sets: SetEntry[], exerciseId: string, range: Range, now: Date): Strength {
  const all = e1rmSeries(sessions, sets, exerciseId);
  const from = rangeStart(range, now);
  const points = from ? all.filter((p) => Date.parse(p.date) >= from.getTime()) : all;
  const record = all.reduce<E1rmPoint | null>((b, p) => (!b || p.e1rm > b.e1rm ? p : b), null);
  const own = sets.filter((s) => s.exerciseId === exerciseId);
  const heaviest = own.reduce<{ kg: number; reps: number } | null>(
    (b, s) => (!b || s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps) ? { kg: s.kg, reps: s.reps } : b), null);
  const mostReps = own.reduce<{ kg: number; reps: number } | null>(
    (b, s) => (!b || s.reps > b.reps || (s.reps === b.reps && s.kg > b.kg) ? { kg: s.kg, reps: s.reps } : b), null);
  return {
    points,
    current: points.length ? points[points.length - 1].e1rm : null,
    change: points.length > 1 ? points[points.length - 1].e1rm - points[0].e1rm : null,
    record,
    heaviest,
    mostReps,
  };
}

/** Oefeningen met minstens één e1RM-punt, meest getraind eerst. */
export function exercisesWithData(exercises: Exercise[], sets: SetEntry[]): Exercise[] {
  const count = new Map<string, number>();
  for (const s of sets) count.set(s.exerciseId, (count.get(s.exerciseId) ?? 0) + 1);
  return exercises
    .filter((e) => (count.get(e.id) ?? 0) > 0)
    .sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || a.name.localeCompare(b.name));
}

/* ── Volume ─────────────────────────────────────────────────── */

export type WeekBucket = { start: Date; value: number; current: boolean };

function weekBuckets(weeks: number, now: Date): WeekBucket[] {
  const thisWeek = weekStart(now).getTime();
  return Array.from({ length: weeks }, (_, i) => {
    const start = new Date(thisWeek - (weeks - 1 - i) * WEEK);
    // Zomertijd: terug naar maandag 00:00.
    return { start: weekStart(new Date(start.getTime() + DAY / 2)), value: 0, current: i === weeks - 1 };
  });
}

function bucketIndex(buckets: WeekBucket[], ms: number): number {
  for (let i = buckets.length - 1; i >= 0; i--) {
    if (ms >= buckets[i].start.getTime()) return ms < buckets[i].start.getTime() + WEEK + DAY ? i : -1;
  }
  return -1;
}

/** Volume (kg × reps) per week, laatste `weeks` weken, huidige week laatst. */
export function weeklyVolume(sessions: Session[], sets: SetEntry[], weeks: number, now: Date): WeekBucket[] {
  const buckets = weekBuckets(weeks, now);
  const start = new Map(sessions.map((s) => [s.id, Date.parse(s.startedAt)]));
  for (const s of sets) {
    const ms = start.get(s.sessionId);
    if (ms == null) continue;
    const i = bucketIndex(buckets, ms);
    if (i >= 0) buckets[i].value += s.kg * s.reps;
  }
  return buckets;
}

/** Totaal volume in [from, to) en de periode ervoor even lang: voor "+8 % t.o.v. vorige periode". */
export function volumeComparison(sessions: Session[], sets: SetEntry[], days: number, now: Date) {
  const to = now.getTime();
  const from = to - days * DAY;
  const prevFrom = from - days * DAY;
  const start = new Map(sessions.map((s) => [s.id, Date.parse(s.startedAt)]));
  let cur = 0;
  let prev = 0;
  for (const s of sets) {
    const ms = start.get(s.sessionId);
    if (ms == null) continue;
    if (ms >= from && ms <= to) cur += s.kg * s.reps;
    else if (ms >= prevFrom && ms < from) prev += s.kg * s.reps;
  }
  return { current: cur, previous: prev, changePct: prev > 0 ? ((cur - prev) / prev) * 100 : null };
}

/** Volume per spiergroep in [from, now]; oefeningen zonder spiergroep onder "other". */
export function volumeByMuscle(sessions: Session[], sets: SetEntry[], exercises: Exercise[], from: Date | null, otherLabel: string) {
  const group = new Map(exercises.map((e) => [e.id, e.muscleGroup?.trim() || otherLabel]));
  const start = new Map(sessions.map((s) => [s.id, Date.parse(s.startedAt)]));
  const totals = new Map<string, number>();
  for (const s of sets) {
    const ms = start.get(s.sessionId);
    if (ms == null || (from && ms < from.getTime())) continue;
    const g = group.get(s.exerciseId) ?? otherLabel;
    totals.set(g, (totals.get(g) ?? 0) + s.kg * s.reps);
  }
  return [...totals.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

/* ── Frequentie ─────────────────────────────────────────────── */

/** Aantal trainingen per week, laatste `weeks` weken. */
export function sessionsPerWeek(sessions: Session[], weeks: number, now: Date): WeekBucket[] {
  const buckets = weekBuckets(weeks, now);
  for (const s of sessions) {
    const i = bucketIndex(buckets, Date.parse(s.startedAt));
    if (i >= 0) buckets[i].value += 1;
  }
  return buckets;
}

/** Weken (zonder de huidige) waarin het weekdoel gehaald is. */
export function consistency(perWeek: WeekBucket[], target: number) {
  const past = perWeek.filter((w) => !w.current);
  return { hit: past.filter((w) => w.value >= target).length, of: past.length };
}

/** Kalender: per week (oud → nieuw) 7 dagen, 1 = getraind, null = nog niet geweest. */
export function trainingCalendar(sessions: Session[], weeks: number, now: Date): (0 | 1 | null)[][] {
  const buckets = weekBuckets(weeks, now);
  const days = new Set(sessions.map((s) => dayKey(new Date(s.startedAt))));
  return buckets.map((b) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = new Date(b.start.getFullYear(), b.start.getMonth(), b.start.getDate() + d);
      if (day.getTime() > now.getTime()) return null;
      return days.has(dayKey(day)) ? 1 : 0;
    }),
  );
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Aantal trainingen per spiergroep (een training telt één keer per spiergroep). */
export function muscleFrequency(sessions: Session[], sets: SetEntry[], exercises: Exercise[], from: Date | null, otherLabel: string) {
  const group = new Map(exercises.map((e) => [e.id, e.muscleGroup?.trim() || otherLabel]));
  const inRange = new Set(sessions.filter((s) => !from || Date.parse(s.startedAt) >= from.getTime()).map((s) => s.id));
  const seen = new Map<string, Set<string>>();
  for (const s of sets) {
    if (!inRange.has(s.sessionId)) continue;
    const g = group.get(s.exerciseId) ?? otherLabel;
    if (!seen.has(g)) seen.set(g, new Set());
    seen.get(g)!.add(s.sessionId);
  }
  return [...seen.entries()].map(([label, ids]) => ({ label, value: ids.size })).sort((a, b) => b.value - a.value);
}

/* ── Inzichten ──────────────────────────────────────────────── */

/**
 * Krachtontwikkeling over `weeks` weken: per oefening met ≥ 2 sessies in
 * die periode de verandering (laatste ÷ eerste e1RM). Gemiddelde en beste.
 */
export function strengthTrend(sessions: Session[], sets: SetEntry[], exercises: Exercise[], weeks: number, now: Date) {
  const from = now.getTime() - weeks * WEEK;
  const changes: { exercise: Exercise; pct: number }[] = [];
  for (const e of exercises) {
    const pts = e1rmSeries(sessions, sets, e.id).filter((p) => Date.parse(p.date) >= from);
    if (pts.length < 2) continue;
    changes.push({ exercise: e, pct: (pts[pts.length - 1].e1rm / pts[0].e1rm - 1) * 100 });
  }
  if (!changes.length) return null;
  const avg = changes.reduce((s, c) => s + c.pct, 0) / changes.length;
  const best = changes.reduce((b, c) => (c.pct > b.pct ? c : b));
  return { avgPct: avg, best, exercises: changes.length };
}

/** Week-index → kort label: "w48" (ISO-weeknummer). */
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / DAY + 1) / 7);
}

