import { describe, expect, it } from 'vitest';
import type { Exercise, Session, SetEntry, Template } from '../db/schema';
import {
  estimateMinutes, nextOrder, nextTemplate, normalizeName, prefill, previousSummary,
  restForPrevious, timerState, weekDays, weekStart, weekVolume,
} from './train';

const set = (p: Partial<SetEntry>): SetEntry => ({
  id: p.id ?? Math.random().toString(36), sessionId: 's1', exerciseId: 'bench', order: 1, kg: 80, reps: 8, ...p,
});

describe('normalizeName', () => {
  it('negeert hoofdletters en spaties', () => {
    expect(normalizeName(' Bench  Press')).toBe(normalizeName('benchpress'));
  });
});

describe('nextOrder', () => {
  it('telt per oefening', () => {
    const sets = [set({ order: 1 }), set({ order: 2 }), set({ exerciseId: 'squat', order: 1 })];
    expect(nextOrder(sets, 'bench')).toBe(3);
    expect(nextOrder(sets, 'squat')).toBe(2);
    expect(nextOrder(sets, 'dl')).toBe(1);
  });
});

describe('restForPrevious', () => {
  const prev = set({ id: 'a', order: 1, completedAt: '2026-12-20T18:00:00.000Z' });

  it('rust = tijd tussen opslaan vorige set en nu', () => {
    const r = restForPrevious([prev], 'bench', undefined, '2026-12-20T18:02:30.000Z');
    expect(r?.set.id).toBe('a');
    expect(r?.restAfterSec).toBe(150);
  });

  it('STOP bepaalt het einde van de rust', () => {
    const timer = { setId: 'a', startedAt: prev.completedAt!, targetSec: 150, stoppedAt: '2026-12-20T18:01:48.000Z' };
    expect(restForPrevious([prev], 'bench', timer, '2026-12-20T18:03:00.000Z')?.restAfterSec).toBe(108);
  });

  it('STOP van een andere set telt niet', () => {
    const timer = { setId: 'x', startedAt: prev.completedAt!, targetSec: 150, stoppedAt: '2026-12-20T18:00:10.000Z' };
    expect(restForPrevious([prev], 'bench', timer, '2026-12-20T18:01:00.000Z')?.restAfterSec).toBe(60);
  });

  it('eerste set van een oefening heeft geen vorige', () => {
    expect(restForPrevious([prev], 'squat', undefined, '2026-12-20T18:01:00.000Z')).toBeNull();
  });

  it('overschrijft geen rust die al gevuld is', () => {
    expect(restForPrevious([{ ...prev, restAfterSec: 90 }], 'bench', undefined, '2026-12-20T18:05:00.000Z')).toBeNull();
  });
});

describe('timerState', () => {
  const timer = { setId: 'a', startedAt: '2026-12-20T18:00:00.000Z', targetSec: 150 };
  const t0 = Date.parse(timer.startedAt);
  it('resterende tijd', () => {
    const s = timerState(timer, t0 + 42_000)!;
    expect(s.remainingSec).toBe(108);
    expect(s.running).toBe(true);
    expect(s.done).toBe(false);
  });
  it('klaar bij het doel, nooit negatief', () => {
    expect(timerState(timer, t0 + 200_000)!.remainingSec).toBe(0);
    expect(timerState(timer, t0 + 200_000)!.done).toBe(true);
  });
  it('bevriest bij STOP', () => {
    const s = timerState({ ...timer, stoppedAt: '2026-12-20T18:01:00.000Z' }, t0 + 500_000)!;
    expect(s.elapsedSec).toBe(60);
    expect(s.running).toBe(false);
  });
  it('geen timer', () => expect(timerState(undefined, t0)).toBeNull());
});

describe('prefill', () => {
  it('draft gaat voor', () => {
    expect(prefill('bench', [set({})], [], { bench: { kg: 85, reps: 5 } })).toEqual({ kg: 85, reps: 5 });
  });
  it('dan de vorige set in deze sessie', () => {
    expect(prefill('bench', [set({ order: 1, kg: 80 }), set({ order: 2, kg: 82.5, reps: 7 })], [], {}))
      .toEqual({ kg: 82.5, reps: 7 });
  });
  it('dan de eerste set van de vorige keer', () => {
    const prev = [set({ sessionId: 'old', order: 2, kg: 80, reps: 6 }), set({ sessionId: 'old', order: 1, kg: 77.5, reps: 8 })];
    expect(prefill('bench', [], prev, {})).toEqual({ kg: 77.5, reps: 8 });
  });
  it('anders standaard, met doel-reps', () => {
    expect(prefill('bench', [], [], {}, 10)).toEqual({ kg: 20, reps: 10 });
  });
});

describe('previousSummary', () => {
  it('80 × 8 · 8 · 7 · 6', () => {
    const sets = [8, 8, 7, 6].map((reps, i) => set({ order: i + 1, reps }));
    expect(previousSummary(sets, 'bench')).toEqual({ kg: 80, reps: [8, 8, 7, 6] });
    expect(previousSummary(sets, 'squat')).toBeNull();
  });
});

describe('nextTemplate', () => {
  const t = (id: string, order: number): Template => ({ id, name: id, order, items: [] });
  const templates = [t('legs', 2), t('push', 0), t('pull', 1)];
  const session = (templateId: string, startedAt: string): Session =>
    ({ id: startedAt, templateId, name: templateId, startedAt, endedAt: startedAt, source: 'app' });

  it('eerste als er nog niets gedaan is', () => {
    expect(nextTemplate(templates, [])?.id).toBe('push');
  });
  it('de volgende na de laatste, en weer rond', () => {
    expect(nextTemplate(templates, [session('push', '2026-12-18T10:00:00Z')])?.id).toBe('pull');
    expect(nextTemplate(templates, [session('pull', '2026-12-18T10:00:00Z'), session('legs', '2026-12-19T10:00:00Z')])?.id).toBe('push');
  });
  it('geen templates', () => expect(nextTemplate([], [])).toBeNull());
});

describe('estimateMinutes', () => {
  it('sets × (werk + rust), afgerond op 5', () => {
    const ex: Exercise[] = [{ id: 'bench', name: 'Bench', defaultRestSec: 150, archived: false }];
    const tpl: Template = { id: 't', name: 'Push', order: 0, items: [
      { exerciseId: 'bench', targetSets: 4, targetReps: 8 },
      { exerciseId: 'onbekend', targetSets: 3, targetReps: 10 },
    ] };
    // 4 × 190 + 3 × 190 = 1330 s ≈ 22 min → 20
    expect(estimateMinutes(tpl, ex)).toBe(20);
  });
});

describe('week', () => {
  const now = new Date(2026, 11, 20, 12); // zondag
  it('week begint op maandag', () => {
    expect(weekStart(now)).toEqual(new Date(2026, 11, 14));
    expect(weekStart(new Date(2026, 11, 14, 8))).toEqual(new Date(2026, 11, 14));
  });
  const sessions: Session[] = [
    { id: 'a', name: 'Push', startedAt: new Date(2026, 11, 14, 18).toISOString(), source: 'app' },
    { id: 'b', name: 'Pull', startedAt: new Date(2026, 11, 16, 18).toISOString(), source: 'app' },
    { id: 'old', name: 'Legs', startedAt: new Date(2026, 11, 13, 18).toISOString(), source: 'app' },
    { id: 'leeg', name: 'Legs', startedAt: new Date(2026, 11, 18, 18).toISOString(), source: 'app' },
  ];
  const sets = [
    set({ sessionId: 'a', kg: 80, reps: 8 }),
    set({ sessionId: 'b', kg: 100, reps: 5 }),
    set({ sessionId: 'old', kg: 100, reps: 10 }),
  ];
  it('volume van deze week', () => {
    expect(weekVolume(sessions, sets, now)).toBe(640 + 500);
  });
  it('getrainde dagen en vandaag', () => {
    const days = weekDays(sessions, sets, now);
    expect(days.map((d) => d.trained)).toEqual([true, false, true, false, false, false, false]);
    expect(days[6].today).toBe(true);
  });
});
