import { describe, expect, it } from 'vitest';
import type { Session, SetEntry } from '../db/schema';
import { dayPartOf, dropPerSet, outliers, performanceIndex, restAnalysis, restInsight, shortRestCost, timeAnalysis } from './analytics';

let n = 0;
const set = (sessionId: string, order: number, kg: number, reps: number, restAfterSec?: number, exerciseId = 'bench'): SetEntry =>
  ({ id: `s${++n}`, sessionId, exerciseId, order, kg, reps, restAfterSec });
const ses = (id: string, startedAt: string, extra: Partial<Session> = {}): Session =>
  ({ id, name: 'Push', startedAt, endedAt: startedAt, source: 'app', ...extra });

/** n sessies met elk een paar (set 1 → set 2) met deze rust en reps. */
function pairs(count: number, rest: number, reps1: number, reps2: number, prefix: string): SetEntry[] {
  return Array.from({ length: count }, (_, i) => [set(`${prefix}${i}`, 1, 80, reps1, rest), set(`${prefix}${i}`, 2, 80, reps2)]).flat();
}

describe('rust → reps', () => {
  it('te weinig data: geen conclusie en hoeveel er ontbreken', () => {
    const r = restAnalysis({ sessions: [], sets: pairs(5, 90, 8, 7, 'a') });
    expect(r.enough).toBe(false);
    expect(r.totalPairs).toBe(5);
    expect(r.missingPairs).toBe(10 + 15);
  });
  it('buckets, beste en advies (laagste binnen 0,3 rep)', () => {
    const sets = [
      ...pairs(15, 45, 8, 5, 'a'),   // < 1:00 → 5 reps
      ...pairs(15, 90, 8, 6, 'b'),   // 1–2 min → 6
      ...pairs(15, 150, 8, 7.8, 'c'), // 2–3 min → 7,8
      ...pairs(15, 200, 8, 8, 'd'),  // 3 min+ → 8
    ];
    const r = restAnalysis({ sessions: [], sets });
    expect(r.enough).toBe(true);
    expect(r.buckets.map((b) => +b.avgReps!.toFixed(2))).toEqual([5, 6, 7.8, 8]);
    expect(r.best).toBe(3);
    expect(r.advice).toBe(2); // 7,8 ligt binnen 0,3 van 8
    expect(r.buckets[0].avgDiff).toBe(-3);
    expect(restInsight({ sessions: [], sets })).toEqual({ restSec: 120, reps: 2 }); // 7,8 − 6 ≈ 2
  });
  it('ander gewicht telt niet als paar', () => {
    const r = restAnalysis({ sessions: [], sets: [set('x', 1, 80, 8, 90), set('x', 2, 85, 6)] });
    expect(r.totalPairs).toBe(0);
  });
  it('kosten van korte rust', () => {
    const sets = [...pairs(15, 90, 8, 6, 'a'), ...pairs(15, 150, 8, 8, 'b')];
    expect(shortRestCost({ sessions: [], sets }, 120)?.diff).toBe(-2);
    expect(shortRestCost({ sessions: [], sets: pairs(3, 90, 8, 6, 'z') }, 120)).toBeNull();
  });
});

describe('tijdstip en dag', () => {
  it('dagdelen', () => {
    expect(dayPartOf(new Date('2026-11-03T07:00:00'))).toBe('morning');
    expect(dayPartOf(new Date('2026-11-03T13:00:00'))).toBe('afternoon');
    expect(dayPartOf(new Date('2026-11-03T18:30:00'))).toBe('evening');
    expect(dayPartOf(new Date('2026-11-03T23:30:00'))).toBeNull();
  });
  it('index = e1RM ÷ mediaan van de 8 weken ervoor; sessies zonder tijd overslaan', () => {
    const sessions = [
      ses('a', '2026-10-01T18:00:00'), ses('b', '2026-10-08T18:00:00'),
      ses('c', '2026-10-15T18:00:00'), ses('d', '2026-10-22T12:00:00', { timeUnknown: true }),
    ];
    const sets = [set('a', 1, 100, 1), set('b', 1, 110, 1), set('c', 1, 105, 1), set('d', 1, 120, 1)];
    const p = performanceIndex({ sessions, sets });
    // b: 110 / mediaan(100) = 1,1; c: 105 / mediaan(100, 110) = 1,0; a heeft geen voorgeschiedenis; d overgeslagen.
    expect(p.map((x) => [x.sessionId, +x.index.toFixed(3)])).toEqual([['b', 1.1], ['c', 1]]);
  });
  it('minimaal 5 sessies per slot, anders geen beste', () => {
    const sessions: Session[] = [];
    const sets: SetEntry[] = [];
    // 6 dinsdagavonden sterk, 6 zaterdagochtenden zwakker.
    for (let i = 0; i < 6; i++) {
      const di = `di${i}`; const za = `za${i}`;
      sessions.push(ses(di, new Date(2026, 8, 1 + 7 * i, 18).toISOString()), ses(za, new Date(2026, 8, 5 + 7 * i, 9).toISOString()));
      sets.push(set(di, 1, 100 + i, 5), set(za, 1, 95 + i, 5));
    }
    const r = timeAnalysis({ sessions, sets });
    expect(r.bestDay?.key).toBe('1'); // dinsdag
    expect(r.bestPart?.key).toBe('evening');
    expect(r.bestCombo?.key).toBe('1|evening');
    const few = timeAnalysis({ sessions: sessions.slice(0, 4), sets });
    expect(few.bestDay).toBeNull();
  });
});

describe('terugval per set', () => {
  it('reps set k ÷ set 1 bij gelijk gewicht', () => {
    const sets = ['a', 'b'].flatMap((s) => [set(s, 1, 80, 10), set(s, 2, 80, 9), set(s, 3, 80, 8), set(s, 4, 70, 10)]);
    const r = dropPerSet({ sessions: [], sets });
    expect(r.values.slice(0, 4)).toEqual([100, 90, 80, null]); // set 4 ander gewicht: stopt
    expect(r.enough).toBe(false); // < 5 sessies
  });
});

describe('opvallende sets', () => {
  it('afwijking ≥ 2 van het gemiddelde van die oefening, dat gewicht en dat setnummer', () => {
    const sets = [
      ...['a', 'b', 'c', 'd'].map((s) => set(s, 1, 80, 8)),
      set('e', 1, 80, 5), // 3 onder verwachting
      set('f', 1, 80, 11), // 3 boven
    ];
    const r = outliers({ sessions: [], sets });
    expect(r.worst.map((o) => o.set.sessionId)).toEqual(['e']);
    expect(r.best?.set.sessionId).toBe('f');
  });
});
