/**
 * Analyse (CLAUDE.md §4). Elke analyse is een pure functie: data in,
 * resultaat uit. Een nieuwe analyse toevoegen raakt geen bestaande code.
 */
import { config } from '../config';
import type { Session, SetEntry } from '../db/schema';
import { e1rm } from './e1rm';

const DAY = 86_400_000;

export type AnalysisInput = { sessions: Session[]; sets: SetEntry[]; exerciseId?: string };

function filterSets(sets: SetEntry[], exerciseId?: string) {
  return exerciseId ? sets.filter((s) => s.exerciseId === exerciseId) : sets;
}

/** Sets per (sessie, oefening), op volgorde van setnummer. */
function groups(sets: SetEntry[]): SetEntry[][] {
  const m = new Map<string, SetEntry[]>();
  for (const s of sets) {
    const k = `${s.sessionId}|${s.exerciseId}`;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(s);
  }
  return [...m.values()].map((g) => g.sort((a, b) => a.order - b.order));
}

const sameWeight = (a: number, b: number) => Math.abs(a - b) <= config.sameWeightKg;

/* ── Rust → reps ────────────────────────────────────────────── */

export type RestBucket = { index: number; from: number; to: number | null; pairs: number; avgReps: number | null; avgDiff: number | null };

export type RestAnalysis = {
  buckets: RestBucket[];
  /** Index van de bucket met het hoogste gemiddelde (alleen buckets met genoeg paren). */
  best: number | null;
  /** Laagste bucket binnen 0,3 rep van de beste: de geadviseerde rust. */
  advice: number | null;
  /** Genoeg paren om iets te concluderen (minstens 2 buckets met ≥ minimum). */
  enough: boolean;
  totalPairs: number;
  /** Ontbrekende paren tot een conclusie (voor "Log nog ~X sets"). */
  missingPairs: number;
};

export function restAnalysis({ sets, exerciseId }: AnalysisInput): RestAnalysis {
  const edges = config.restBucketEdgesSec;
  const ranges = [0, ...edges].map((from, i) => ({ from, to: i < edges.length ? edges[i] : null }));
  const acc = ranges.map(() => ({ n: 0, reps: 0, diff: 0 }));
  for (const g of groups(filterSets(sets, exerciseId))) {
    for (let i = 0; i + 1 < g.length; i++) {
      const a = g[i];
      const b = g[i + 1];
      if (a.restAfterSec == null || !sameWeight(a.kg, b.kg)) continue;
      const bi = ranges.findIndex((r) => a.restAfterSec! >= r.from && (r.to == null || a.restAfterSec! < r.to));
      acc[bi].n += 1;
      acc[bi].reps += b.reps;
      acc[bi].diff += b.reps - a.reps;
    }
  }
  const buckets: RestBucket[] = ranges.map((r, i) => ({
    index: i, from: r.from, to: r.to, pairs: acc[i].n,
    avgReps: acc[i].n ? acc[i].reps / acc[i].n : null,
    avgDiff: acc[i].n ? acc[i].diff / acc[i].n : null,
  }));
  const min = config.minPairsPerBucket;
  const usable = buckets.filter((b) => b.pairs >= min);
  const enough = usable.length >= 2;
  let best: number | null = null;
  let advice: number | null = null;
  if (enough) {
    const top = usable.reduce((x, b) => (b.avgReps! > x.avgReps! ? b : x));
    best = top.index;
    advice = usable.filter((b) => top.avgReps! - b.avgReps! <= 0.3).sort((a, b) => a.from - b.from)[0].index;
  }
  const sorted = [...buckets].sort((a, b) => b.pairs - a.pairs);
  const missingPairs = enough ? 0 : Math.max(0, min - (sorted[0]?.pairs ?? 0)) + Math.max(0, min - (sorted[1]?.pairs ?? 0));
  return { buckets, best, advice, enough, totalPairs: acc.reduce((s, a) => s + a.n, 0), missingPairs };
}

/**
 * Grootste bevinding voor de hero: verschil in reps (set n+1 − set n)
 * bij korte rust (< grens) t.o.v. langere rust. Null bij te weinig paren.
 */
export function shortRestCost({ sets, exerciseId }: AnalysisInput, thresholdSec: number) {
  let sN = 0, sD = 0, lN = 0, lD = 0;
  for (const g of groups(filterSets(sets, exerciseId))) {
    for (let i = 0; i + 1 < g.length; i++) {
      const a = g[i];
      const b = g[i + 1];
      if (a.restAfterSec == null || !sameWeight(a.kg, b.kg)) continue;
      if (a.restAfterSec < thresholdSec) { sN++; sD += b.reps - a.reps; } else { lN++; lD += b.reps - a.reps; }
    }
  }
  if (sN < config.minPairsPerBucket || lN < config.minPairsPerBucket) return null;
  return { diff: sD / sN - lD / lN, shortPairs: sN, longPairs: lN };
}

/* ── Tijdstip en dag ────────────────────────────────────────── */

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type IndexPoint = { sessionId: string; exerciseId: string; date: Date; index: number };

/**
 * Prestatie-index per sessie per oefening: e1RM van die sessie ÷ mediaan
 * e1RM van die oefening over de 8 weken ervoor. Sessies zonder tijd
 * (import) tellen niet mee.
 */
export function performanceIndex({ sessions, sets, exerciseId }: AnalysisInput): IndexPoint[] {
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const best = new Map<string, { sessionId: string; exerciseId: string; ms: number; v: number; timeUnknown: boolean }>();
  for (const s of filterSets(sets, exerciseId)) {
    const session = byId.get(s.sessionId);
    if (!session) continue;
    const v = e1rm(s.kg, s.reps);
    if (v == null) continue;
    const k = `${s.sessionId}|${s.exerciseId}`;
    const cur = best.get(k);
    if (!cur || v > cur.v) best.set(k, { sessionId: s.sessionId, exerciseId: s.exerciseId, ms: Date.parse(session.startedAt), v, timeUnknown: !!session.timeUnknown });
  }
  const perExercise = new Map<string, { ms: number; v: number }[]>();
  for (const b of best.values()) {
    if (!perExercise.has(b.exerciseId)) perExercise.set(b.exerciseId, []);
    perExercise.get(b.exerciseId)!.push({ ms: b.ms, v: b.v });
  }
  const window = config.baselineWeeks * 7 * DAY;
  const out: IndexPoint[] = [];
  for (const b of best.values()) {
    if (b.timeUnknown) continue;
    const prior = perExercise.get(b.exerciseId)!.filter((p) => p.ms < b.ms && p.ms >= b.ms - window).map((p) => p.v);
    if (!prior.length) continue;
    out.push({ sessionId: b.sessionId, exerciseId: b.exerciseId, date: new Date(b.ms), index: b.v / median(prior) });
  }
  return out;
}

export type Slot = { key: string; sessions: number; avg: number | null; enough: boolean };

function slots(points: IndexPoint[], keyOf: (d: Date) => string | null, keys: string[]): Slot[] {
  const acc = new Map<string, { ids: Set<string>; sum: number; n: number }>();
  for (const p of points) {
    const k = keyOf(p.date);
    if (k == null) continue;
    if (!acc.has(k)) acc.set(k, { ids: new Set(), sum: 0, n: 0 });
    const a = acc.get(k)!;
    a.ids.add(p.sessionId);
    a.sum += p.index;
    a.n += 1;
  }
  return keys.map((k) => {
    const a = acc.get(k);
    const sessions = a?.ids.size ?? 0;
    return { key: k, sessions, avg: a ? a.sum / a.n : null, enough: sessions >= config.minSessionsPerSlot };
  });
}

export type DayPart = keyof typeof config.dayParts;
export const DAY_PARTS = Object.keys(config.dayParts) as DayPart[];

export function dayPartOf(d: Date): DayPart | null {
  const h = d.getHours();
  for (const k of DAY_PARTS) {
    const [from, to] = config.dayParts[k];
    if (h >= from && h < to) return k;
  }
  return null;
}

/** Gemiddelde index per dagdeel en per weekdag (ma = 0). */
export function timeAnalysis(input: AnalysisInput) {
  const points = performanceIndex(input);
  const parts = slots(points, dayPartOf, DAY_PARTS);
  const days = slots(points, (d) => String((d.getDay() + 6) % 7), ['0', '1', '2', '3', '4', '5', '6']);
  const enoughParts = parts.filter((s) => s.enough);
  const enoughDays = days.filter((s) => s.enough);
  const bestPart = enoughParts.length ? enoughParts.reduce((a, b) => (b.avg! > a.avg! ? b : a)) : null;
  const bestDay = enoughDays.length ? enoughDays.reduce((a, b) => (b.avg! > a.avg! ? b : a)) : null;
  // Beste combinatie dag + dagdeel (bijv. "dinsdagavond").
  const combos = slots(points, (d) => {
    const p = dayPartOf(d);
    return p ? `${(d.getDay() + 6) % 7}|${p}` : null;
  }, [...Array(7).keys()].flatMap((d) => DAY_PARTS.map((p) => `${d}|${p}`)));
  const enoughCombos = combos.filter((c) => c.enough);
  const bestCombo = enoughCombos.length ? enoughCombos.reduce((a, b) => (b.avg! > a.avg! ? b : a)) : null;
  return { parts, days, bestPart, bestDay, bestCombo, points: points.length };
}

/* ── Terugval per set ───────────────────────────────────────── */

/** Reps in set k ÷ reps in set 1 bij gelijk gewicht, gemiddeld, k = 1…n (in %). */
export function dropPerSet({ sets, exerciseId }: AnalysisInput) {
  const n = config.dropSets;
  const sum = Array(n).fill(0);
  const cnt = Array(n).fill(0);
  for (const g of groups(filterSets(sets, exerciseId))) {
    const first = g[0];
    if (!first || first.reps <= 0) continue;
    for (let k = 0; k < Math.min(n, g.length); k++) {
      if (!sameWeight(g[k].kg, first.kg)) break;
      sum[k] += g[k].reps / first.reps;
      cnt[k] += 1;
    }
  }
  const values = sum.map((s, k) => (cnt[k] ? Math.round((s / cnt[k]) * 100) : null));
  return { values, counts: cnt, sessions: cnt[0], enough: cnt[0] >= config.minSessionsPerSlot && (cnt[1] ?? 0) > 0 };
}

/* ── Opvallende sets ────────────────────────────────────────── */

export type Outlier = { set: SetEntry; expected: number; diff: number; restBeforeSec: number | null };

/**
 * Sets die ≥ 2 reps afwijken van het gemiddelde van die oefening, dat
 * gewicht en dat setnummer (minstens 3 andere sets als vergelijking).
 * De 3 meest negatieve en de beste positieve.
 */
export function outliers({ sets, exerciseId }: AnalysisInput) {
  const own = filterSets(sets, exerciseId);
  const keyOf = (s: SetEntry) => `${s.exerciseId}|${Math.round(s.kg / config.sameWeightKg)}|${s.order}`;
  const acc = new Map<string, { sum: number; n: number }>();
  for (const s of own) {
    const k = keyOf(s);
    const a = acc.get(k) ?? { sum: 0, n: 0 };
    a.sum += s.reps;
    a.n += 1;
    acc.set(k, a);
  }
  const prevRest = new Map<string, number | null>();
  for (const g of groups(own)) for (let i = 0; i < g.length; i++) prevRest.set(g[i].id, i > 0 ? g[i - 1].restAfterSec ?? null : null);
  const found: Outlier[] = [];
  for (const s of own) {
    const a = acc.get(keyOf(s))!;
    if (a.n - 1 < 3) continue;
    const expected = (a.sum - s.reps) / (a.n - 1);
    const diff = s.reps - expected;
    if (Math.abs(diff) >= config.outlierReps) found.push({ set: s, expected, diff, restBeforeSec: prevRest.get(s.id) ?? null });
  }
  const worst = found.filter((o) => o.diff < 0).sort((a, b) => a.diff - b.diff).slice(0, 3);
  const bestOne = found.filter((o) => o.diff > 0).sort((a, b) => b.diff - a.diff)[0] ?? null;
  return { worst, best: bestOne };
}

/* ── Inzicht voor Home ──────────────────────────────────────── */

/** "Rust 2:00 tussen sets. Korter kost je 2 reps." Null als de data het niet draagt. */
export function restInsight(input: AnalysisInput) {
  const r = restAnalysis(input);
  if (!r.enough || r.advice == null || r.advice === 0) return null;
  const advice = r.buckets[r.advice];
  const shorter = r.buckets.slice(0, r.advice).filter((b) => b.pairs >= config.minPairsPerBucket);
  if (!shorter.length) return null;
  const worse = shorter[shorter.length - 1];
  const cost = Math.round(advice.avgReps! - worse.avgReps!);
  if (cost < 1) return null;
  return { restSec: advice.from, reps: cost };
}
