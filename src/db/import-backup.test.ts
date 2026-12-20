import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { parseCsv, planImport } from '../logic/import';
import { parseBackup } from '../logic/backup';
import { createBackup, readAll, restoreBackup, wipeAll } from './backup';
import { applyImport, existingImportHashes } from './importer';
import { createExercise, createTemplate, listExercises, listSessions, saveTemplate } from './repo';
import { resetDbConnection } from './schema';
import { logSet, finishWorkout, startWorkout } from './workout';

beforeEach(async () => {
  await resetDbConnection();
  globalThis.indexedDB = new IDBFactory();
});

const HEADER = 'datum,tijd,training,oefening,set,kg,reps,rust_sec,notitie';
const CSV = [
  HEADER,
  '2026-11-04,,Push day,Bench press,1,80,8,150,',
  '2026-11-04,,Push day,Bench press,2,80,7,,',
  '2026-11-05,,Pull day,Pull-up,1,0,10,,lichaamsgewicht',
].join('\n');

async function runImport(text: string, merges: Record<string, string> = {}) {
  const { rows } = parseCsv(text);
  const plan = planImport(rows, { exercises: await listExercises(), sessions: await listSessions(), hashes: await existingImportHashes() }, merges);
  return { plan, result: await applyImport(plan) };
}

describe('import', () => {
  it('importeert sessies, sets en oefeningen met source import', async () => {
    await createExercise('bench PRESS'); // bestaat al: hergebruiken
    const { result } = await runImport(CSV);
    expect(result).toEqual({ sets: 3, sessions: 2, exercises: 1 });
    const data = await readAll();
    expect(data.exercises.map((e) => e.name).sort()).toEqual(['Pull-up', 'bench PRESS']);
    expect(data.sessions.every((s) => s.source === 'import' && s.timeUnknown && s.endedAt)).toBe(true);
    const bench = data.sets.filter((s) => s.kg === 80).sort((a, b) => a.order - b.order);
    expect(bench.map((s) => s.restAfterSec)).toEqual([150, undefined]);
    expect(data.sets.find((s) => s.kg === 0)?.note).toBe('lichaamsgewicht');
  });

  it('twee keer importeren voegt niets dubbel toe; nieuwe regels gaan naar dezelfde sessie', async () => {
    await runImport(CSV);
    const again = await runImport(CSV);
    expect(again.plan.duplicates).toBe(3);
    expect(again.result.sets).toBe(0);
    const more = await runImport(`${CSV}\n2026-11-04,,Push day,Bench press,3,80,6,,`);
    expect(more.result).toEqual({ sets: 1, sessions: 0, exercises: 0 });
    expect((await readAll()).sessions).toHaveLength(2);
  });
});

describe('back-up', () => {
  it('back-up → wissen → terugzetten brengt alles terug', async () => {
    await runImport(CSV);
    const ex = await createExercise('Dips');
    const tpl = await createTemplate('Push day');
    await saveTemplate({ ...tpl, items: [{ exerciseId: ex.id, targetSets: 3, targetReps: 10 }] });
    let a = await startWorkout(tpl, 'x', new Date('2026-12-20T18:00:00Z'));
    a = (await logSet(a, ex.id, 0, 12, new Date('2026-12-20T18:01:00Z'))).active;
    await finishWorkout(a, new Date('2026-12-20T18:30:00Z'));

    const before = await readAll();
    const text = JSON.stringify(await createBackup());
    await wipeAll();
    expect(await readAll()).toEqual({ exercises: [], templates: [], sessions: [], sets: [] });

    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await restoreBackup(parsed.backup, 'replace');
    // Inhoud vergelijken; updatedAt is na terugzetten bewust nieuw (het moet weer synchroniseren).
    const sort = <T extends { id: string }>(x: T[]) =>
      JSON.parse(JSON.stringify([...x].sort((p, q) => p.id.localeCompare(q.id)).map(({ updatedAt: _u, ...r }: T & { updatedAt?: string }) => r)));
    const after = await readAll();
    for (const k of ['exercises', 'templates', 'sessions', 'sets'] as const) {
      expect(sort(after[k] as { id: string }[])).toEqual(sort(before[k] as { id: string }[]));
    }
  });

  it('samenvoegen voegt alleen ontbrekende records toe', async () => {
    await runImport(CSV);
    const backup = await createBackup();
    await createExercise('Dips');
    await restoreBackup(backup, 'merge');
    const data = await readAll();
    expect(data.exercises).toHaveLength(3);
    expect(data.sets).toHaveLength(3);
  });

  it('weigert vreemde bestanden', () => {
    expect(parseBackup('geen json')).toEqual({ ok: false, error: 'notJson' });
    expect(parseBackup('{"app":"iets"}')).toEqual({ ok: false, error: 'notSetlog' });
    expect(parseBackup('{"app":"setlog","version":99,"data":{}}')).toEqual({ ok: false, error: 'tooNew' });
    expect(parseBackup('{"app":"setlog","version":1,"data":{"exercises":[]}}')).toEqual({ ok: false, error: 'invalid' });
  });
});

// Acceptatie fase 3: het echte import.csv van de gebruiker (staat niet in git).
const REAL = new URL('../../import.csv', import.meta.url);
describe.skipIf(!existsSync(REAL))('import.csv van de gebruiker', () => {
  it('komt zonder fouten binnen', async () => {
    const text = readFileSync(REAL, 'utf8');
    const { rows, problems } = parseCsv(text);
    expect(problems.filter((p) => p.kind === 'error')).toEqual([]);
    const { result } = await runImport(text);
    expect(result.sets).toBe(rows.length);
    const again = await runImport(text);
    expect(again.result.sets).toBe(0);
  });
});
