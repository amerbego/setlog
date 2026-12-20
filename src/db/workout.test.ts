import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createExercise, createTemplate, getActive, getSession, listSessions, saveTemplate, setsForSession,
} from './repo';
import { resetDbConnection } from './schema';
import { addExerciseToWorkout, adjustTimer, finishWorkout, logSet, previousSessionSets, startWorkout, stopTimer } from './workout';

const at = (min: number, sec = 0) => new Date(Date.UTC(2026, 11, 20, 18, min, sec));

beforeEach(async () => {
  await resetDbConnection();
  globalThis.indexedDB = new IDBFactory();
});

async function setup() {
  const bench = await createExercise('Bench press', 'Borst');
  const ohp = await createExercise('Overhead press');
  const tpl = await createTemplate('Push day');
  tpl.items = [
    { exerciseId: bench.id, targetSets: 3, targetReps: 8 },
    { exerciseId: ohp.id, targetSets: 3, targetReps: 10 },
  ];
  await saveTemplate(tpl);
  return { bench, ohp, tpl };
}

describe('oefeningen', () => {
  it('dezelfde naam wordt hergebruikt', async () => {
    const a = await createExercise('Bench press');
    const b = await createExercise('  bench PRESS');
    expect(b.id).toBe(a.id);
  });
});

describe('training loggen', () => {
  it('volledige training: sets, rust, afronden, en na herladen alles terug', async () => {
    const { bench, ohp, tpl } = await setup();
    let active = await startWorkout(tpl, 'Training', at(0));
    expect(active.exerciseIds).toEqual([bench.id, ohp.id]);

    active = (await logSet(active, bench.id, 80, 8, at(1))).active;
    expect(active.timer?.targetSec).toBe(150);
    active = (await logSet(active, bench.id, 80, 8, at(3, 30))).active; // 150 s rust
    active = await stopTimer(active, at(4, 52)); // STOP na 82 s
    active = (await logSet(active, bench.id, 80, 6, at(5, 30))).active;

    active = await addExerciseToWorkout(active, ohp.id);
    active = await adjustTimer(active, -15);
    expect(active.timer?.targetSec).toBe(135);
    active = (await logSet(active, ohp.id, 40, 10, at(8))).active;

    // "Herladen": verbinding dicht, alles opnieuw lezen.
    await resetDbConnection();
    const restored = await getActive();
    expect(restored?.sessionId).toBe(active.sessionId);
    expect(restored?.current).toBe(1);

    const sets = await setsForSession(active.sessionId);
    const benchSets = sets.filter((s) => s.exerciseId === bench.id).sort((a, b) => a.order - b.order);
    expect(benchSets.map((s) => s.order)).toEqual([1, 2, 3]);
    expect(benchSets.map((s) => s.restAfterSec)).toEqual([150, 82, undefined]);
    // De set van een andere oefening ertussen raakt de rust van bench niet.
    expect(sets.find((s) => s.exerciseId === ohp.id)?.order).toBe(1);

    await finishWorkout(restored!, at(10));
    expect(await getActive()).toBeUndefined();
    const session = await getSession(active.sessionId);
    expect(session?.endedAt).toBe(at(10).toISOString());
    expect(session?.source).toBe('app');
    expect(session?.name).toBe('Push day');
  });

  it('een lopende training wordt niet dubbel gestart', async () => {
    const { tpl } = await setup();
    const a = await startWorkout(tpl, 'Training', at(0));
    const b = await startWorkout(null, 'Training', at(1));
    expect(b.sessionId).toBe(a.sessionId);
  });

  it('training zonder sets wordt weggegooid bij KLAAR', async () => {
    const { tpl } = await setup();
    const a = await startWorkout(tpl, 'Training', at(0));
    await finishWorkout(a, at(1));
    expect(await listSessions()).toEqual([]);
  });

  it('vorige keer = de laatste andere sessie met die oefening', async () => {
    const { bench, tpl } = await setup();
    let a = await startWorkout(tpl, 'Training', at(0));
    a = (await logSet(a, bench.id, 80, 8, at(1))).active;
    a = (await logSet(a, bench.id, 80, 7, at(4))).active;
    await finishWorkout(a, at(10));

    const b = await startWorkout(tpl, 'Training', at(30));
    const prev = await previousSessionSets(bench.id, b.sessionId);
    expect(prev.map((s) => s.reps).sort()).toEqual([7, 8]);
  });
});
