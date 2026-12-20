import { describe, expect, it } from 'vitest';
import type { Exercise, Session, SetEntry } from '../db/schema';
import { e1rm, e1rmSeries } from './e1rm';
import {
  completedSessions, consistency, muscleFrequency, sessionsPerWeek, strength, strengthTrend, trainingCalendar,
  volumeByMuscle, volumeComparison, weeklyVolume,
} from './progress';

const ex = (id: string, muscleGroup?: string): Exercise => ({ id, name: id, muscleGroup, defaultRestSec: 150, archived: false });
const ses = (id: string, startedAt: string): Session => ({ id, name: 'Push', startedAt, endedAt: startedAt, source: 'app' });
let n = 0;
const set = (sessionId: string, exerciseId: string, order: number, kg: number, reps: number, restAfterSec?: number): SetEntry =>
  ({ id: `s${++n}`, sessionId, exerciseId, order, kg, reps, restAfterSec });

// Drie voorbeeldsessies bench press (handmatig nagerekend hieronder).
const sessions = [
  ses('a', '2026-11-02T18:00:00'), // ma week 45
  ses('b', '2026-11-09T18:00:00'), // ma week 46
  ses('c', '2026-11-16T18:00:00'), // ma week 47
];
const sets = [
  set('a', 'bench', 1, 80, 8), set('a', 'bench', 2, 80, 7), set('a', 'bench', 3, 75, 10),
  set('b', 'bench', 1, 82.5, 8), set('b', 'bench', 2, 82.5, 6), set('b', 'squat', 1, 100, 5),
  set('c', 'bench', 1, 85, 6), set('c', 'bench', 2, 60, 15),
];

describe('e1RM (Epley)', () => {
  it('kg × (1 + reps/30), alleen 1–12 reps', () => {
    expect(e1rm(80, 8)).toBeCloseTo(101.333, 3);
    expect(e1rm(100, 1)).toBeCloseTo(103.333, 3);
    expect(e1rm(60, 15)).toBeNull();
    expect(e1rm(80, 0)).toBeNull();
  });
  it('per sessie de hoogste', () => {
    const s = e1rmSeries(sessions, sets, 'bench');
    // a: max(80×(1+8/30)=101,33; 80×(1+7/30)=98,67; 75×(1+10/30)=100) = 101,33
    // b: max(82,5×1,2667=104,5; 82,5×1,2=99) = 104,5
    // c: 85×1,2=102 (60×15 telt niet)
    expect(s.map((p) => +p.e1rm.toFixed(2))).toEqual([101.33, 104.5, 102]);
  });
});

describe('kracht', () => {
  const now = new Date('2026-11-20T12:00:00');
  it('huidig, verschil, record, zwaarst, meeste reps', () => {
    const st = strength(sessions, sets, 'bench', 'all', now);
    expect(st.current).toBeCloseTo(102, 5);
    expect(st.change).toBeCloseTo(102 - 101.333, 2);
    expect(st.record?.sessionId).toBe('b');
    expect(st.heaviest).toEqual({ kg: 85, reps: 6 });
    expect(st.mostReps).toEqual({ kg: 60, reps: 15 });
  });
  it('periode 1M laat oudere punten weg', () => {
    const st = strength(sessions, sets, 'bench', 'm1', new Date('2026-12-05T12:00:00'));
    expect(st.points.map((p) => p.sessionId)).toEqual(['b', 'c']);
  });
});

describe('volume', () => {
  const now = new Date('2026-11-18T12:00:00'); // woensdag week 47
  it('per week, handmatig', () => {
    const w = weeklyVolume(sessions, sets, 3, now);
    // week 45: 640+560+750 = 1.950; week 46: 660+495+500 = 1.655; week 47: 510+900 = 1.410
    expect(w.map((b) => b.value)).toEqual([1950, 1655, 1410]);
    expect(w.map((b) => b.current)).toEqual([false, false, true]);
  });
  it('vergelijking met vorige periode', () => {
    const c = volumeComparison(sessions, sets, 7, now);
    expect(c.current).toBe(1410 + 0); // alleen c (16 nov) valt in de laatste 7 dagen
    expect(c.previous).toBe(1655);
  });
  it('per spiergroep', () => {
    const exercises = [ex('bench', 'Borst'), ex('squat')];
    expect(volumeByMuscle(sessions, sets, exercises, null, 'Overig')).toEqual([
      { label: 'Borst', value: 1950 + 1155 + 1410 },
      { label: 'Overig', value: 500 },
    ]);
  });
});

describe('frequentie', () => {
  const now = new Date('2026-11-18T12:00:00');
  it('per week, consistentie en kalender', () => {
    const w = sessionsPerWeek(sessions, 3, now);
    expect(w.map((b) => b.value)).toEqual([1, 1, 1]);
    expect(consistency(w, 1)).toEqual({ hit: 2, of: 2 });
    const cal = trainingCalendar(sessions, 3, now);
    expect(cal[2].slice(0, 4)).toEqual([1, 0, 0, null]); // ma getraind, di/wo niet, do nog niet
  });
  it('spiergroepen tellen een training één keer', () => {
    const exercises = [ex('bench', 'Borst'), ex('squat', 'Benen')];
    expect(muscleFrequency(sessions, sets, exercises, null, 'Overig')).toEqual([
      { label: 'Borst', value: 3 },
      { label: 'Benen', value: 1 },
    ]);
  });
  it('alleen afgeronde sessies met sets', () => {
    const open: Session = { id: 'x', name: 'Open', startedAt: '2026-11-18T10:00:00', source: 'app' };
    expect(completedSessions([...sessions, open], sets).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('kracht-inzicht', () => {
  it('gemiddelde en beste verandering', () => {
    const r = strengthTrend(sessions, sets, [ex('bench'), ex('squat')], 8, new Date('2026-11-20T12:00:00'));
    expect(r?.exercises).toBe(1); // squat heeft maar 1 sessie
    expect(r?.avgPct).toBeCloseTo((102 / 101.3333 - 1) * 100, 2);
  });
});
