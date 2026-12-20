import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb, resetDbConnection } from '../db/schema';
import {
  createExercise, createTemplate, deleteSet, getExercise, listExercises, listSessions, listSets, saveExercise,
  saveTemplate, setsForSession,
} from '../db/repo';
import { finishWorkout, logSet, startWorkout } from '../db/workout';
import { syncOnce } from './engine';
import { FakeRemote } from './fakeRemote';

let remote: FakeRemote;
const devices = { A: new IDBFactory(), B: new IDBFactory() };
async function on(device: keyof typeof devices) {
  await resetDbConnection();
  globalThis.indexedDB = devices[device];
}
const at = (min: number) => new Date(Date.UTC(2026, 11, 20, 18, min));

beforeEach(async () => {
  remote = new FakeRemote();
  devices.A = new IDBFactory();
  devices.B = new IDBFactory();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at(0));
});
afterEach(() => vi.useRealTimers());

async function workoutOnA() {
  await on('A');
  const bench = await createExercise('Bench press');
  const tpl = await createTemplate('Push day');
  await saveTemplate({ ...tpl, items: [{ exerciseId: bench.id, targetSets: 3, targetReps: 8 }] });
  let a = await startWorkout(tpl, 'x', at(1));
  a = (await logSet(a, bench.id, 80, 8, at(2))).active;
  a = (await logSet(a, bench.id, 80, 7, at(5))).active;
  await finishWorkout(a, at(10));
  return { bench, sessionId: a.sessionId };
}

describe('synchronisatie', () => {
  it('training van A verschijnt op B, met dezelfde ids en rust', async () => {
    const { sessionId } = await workoutOnA();
    const r1 = await syncOnce(remote);
    expect(r1.pushed).toBe(5); // oefening, template, sessie, 2 sets

    await on('B');
    const r2 = await syncOnce(remote);
    expect(r2.changed).toBe(5);
    expect((await listSessions()).map((s) => s.id)).toEqual([sessionId]);
    const sets = await setsForSession(sessionId);
    expect(sets.map((s) => [s.order, s.reps, s.restAfterSec])).toEqual([[1, 8, 180], [2, 7, undefined]]);

    // Niets meer te doen: geen dirty records en geen nieuwe wijzigingen.
    const r3 = await syncOnce(remote);
    expect(r3).toMatchObject({ pushed: 0, changed: 0 });
  });

  it('een verwijderde set verdwijnt op beide apparaten', async () => {
    const { sessionId } = await workoutOnA();
    await syncOnce(remote);
    await on('B');
    await syncOnce(remote);
    const [first] = await setsForSession(sessionId);
    vi.setSystemTime(at(20));
    await deleteSet(first.id);
    await syncOnce(remote);
    expect(await setsForSession(sessionId)).toHaveLength(1);

    await on('A');
    await syncOnce(remote);
    expect((await setsForSession(sessionId)).map((s) => s.reps)).toEqual([7]);
    expect(await listSets()).toHaveLength(1);
  });

  it('een lopende training gaat pas na KLAAR naar de server', async () => {
    await on('A');
    const bench = await createExercise('Bench press');
    let a = await startWorkout(null, 'Training', at(1));
    a = (await logSet(a, bench.id, 80, 8, at(2))).active;
    await syncOnce(remote, { excludeSessionId: a.sessionId });
    const kinds = [...remote.rows.values()].map((r) => r.kind);
    expect(kinds).toEqual(['exercises']);

    await finishWorkout(a, at(10));
    await syncOnce(remote);
    expect([...remote.rows.values()].map((r) => r.kind).sort()).toEqual(['exercises', 'sessions', 'sets']);
  });

  it('conflict: de nieuwste wijziging wint, ook als die eerst gesynchroniseerd is', async () => {
    const { bench } = await workoutOnA();
    await syncOnce(remote);
    await on('B');
    await syncOnce(remote);

    // A wijzigt om 18:30 (offline), B om 18:40 en synchroniseert eerst.
    await on('A');
    vi.setSystemTime(at(30));
    await saveExercise({ ...(await getExercise(bench.id))!, name: 'Bankdrukken' });
    await on('B');
    vi.setSystemTime(at(40));
    await saveExercise({ ...(await getExercise(bench.id))!, name: 'Bench press (barbell)' });
    await syncOnce(remote);

    await on('A');
    await syncOnce(remote); // oudere versie van A wordt door de server genegeerd
    expect((await getExercise(bench.id))?.name).toBe('Bench press (barbell)');
    await on('B');
    await syncOnce(remote);
    expect((await getExercise(bench.id))?.name).toBe('Bench press (barbell)');
  });

  it('lokale wijziging die nieuwer is blijft staan bij ophalen', async () => {
    const { bench } = await workoutOnA();
    await syncOnce(remote);
    await on('B');
    await syncOnce(remote);
    vi.setSystemTime(at(40));
    await saveExercise({ ...(await getExercise(bench.id))!, name: 'Nieuw op B' });
    // Server krijgt intussen een oudere wijziging van A.
    await on('A');
    vi.setSystemTime(at(30));
    await saveExercise({ ...(await getExercise(bench.id))!, name: 'Ouder op A' });
    await syncOnce(remote);
    await on('B');
    await syncOnce(remote);
    expect((await listExercises()).map((e) => e.name)).toEqual(['Nieuw op B']);
  });
});

describe('migratie naar versie 3', () => {
  it('bestaande data wordt gemarkeerd voor de eerste sync', async () => {
    await on('A');
    const old = await openDB('setlog', 2, {
      upgrade(db) {
        db.createObjectStore('exercises', { keyPath: 'id' }).createIndex('byName', 'name');
        db.createObjectStore('templates', { keyPath: 'id' });
        db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byStartedAt', 'startedAt');
        const sets = db.createObjectStore('sets', { keyPath: 'id' });
        sets.createIndex('bySession', 'sessionId');
        sets.createIndex('byExercise', 'exerciseId');
        sets.createIndex('byImportHash', 'importHash');
        db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
    await old.put('exercises', { id: 'e1', name: 'Dips', defaultRestSec: 150, archived: false });
    old.close();

    const db = await getDb();
    const e = await db.get('exercises', 'e1');
    expect(e?.dirty).toBe(1);
    expect(e?.updatedAt).toBeTruthy();
    const r = await syncOnce(remote);
    expect(r.pushed).toBe(1);
  });
});
