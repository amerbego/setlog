import { describe, expect, it } from 'vitest';
import type { Exercise, Session } from '../db/schema';
import { hashString, parseCsv, parseDate, parseNumber, parseTime, planImport, toIso } from './import';

const HEADER = 'datum,tijd,training,oefening,set,kg,reps,rust_sec,notitie';
const empty = { exercises: [] as Exercise[], sessions: [] as Session[], hashes: new Set<string>() };

describe('hulpjes', () => {
  it('getallen met komma of punt', () => {
    expect(parseNumber('82,5')).toBe(82.5);
    expect(parseNumber('82.5')).toBe(82.5);
    expect(parseNumber(' 80 ')).toBe(80);
    expect(parseNumber('1.082,5')).toBe(1082.5);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
  it('datums', () => {
    expect(parseDate('2026-11-04')).toBe('2026-11-04');
    expect(parseDate('4-11-2026')).toBe('2026-11-04');
    expect(parseDate('04/11/2026')).toBe('2026-11-04');
    expect(parseDate('2026-02-30')).toBeNull();
    expect(parseDate('gisteren')).toBeNull();
  });
  it('tijden', () => {
    expect(parseTime('18:30')).toBe('18:30');
    expect(parseTime('8.05')).toBe('08:05');
    expect(parseTime('')).toBeNull();
    expect(parseTime('25:00')).toBeUndefined();
  });
  it('hash is stabiel', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
    expect(hashString('abc')).not.toBe(hashString('abd'));
  });
});

describe('parseCsv', () => {
  it('voorbeeldregel uit CLAUDE.md', () => {
    const { rows, problems } = parseCsv(`${HEADER}\n2026-11-04,18:30,Push day,Bench press,1,80,8,150,`);
    expect(problems).toEqual([]);
    expect(rows[0]).toMatchObject({
      line: 2, date: '2026-11-04', time: '18:30', training: 'Push day', exercise: 'Bench press',
      set: 1, kg: 80, reps: 8, restSec: 150, note: undefined,
    });
  });

  it('puntkomma en kg met komma', () => {
    const csv = 'datum;tijd;training;oefening;set;kg;reps;rust_sec;notitie\n2026-11-04;;Push;Bench;1;82,5;8;;per kant';
    const { rows, problems } = parseCsv(csv);
    expect(problems).toEqual([]);
    expect(rows[0]).toMatchObject({ kg: 82.5, time: null, note: 'per kant', restSec: null });
  });

  it('kg met komma tussen aanhalingstekens bij komma-scheiding', () => {
    const { rows } = parseCsv(`${HEADER}\n2026-11-04,,Push,Bench,1,"82,5",8,,`);
    expect(rows[0].kg).toBe(82.5);
  });

  it('meldt problemen en slaat foute regels over', () => {
    const csv = [
      HEADER,
      '2026-11-04,,Push,Bench,1,,8,,', // lege kg
      '2026-11-04,,Push,Bench,2,80,,,', // lege reps
      'morgen,,Push,Bench,3,80,8,,', // onbekende datum
      '2026-11-04,,Push,Bench,4,450,8,,', // zwaar: waarschuwing, wel importeren
      '2026-11-04,,Push,Bench,5,80,60,,', // veel reps: waarschuwing
      '2026-11-04,25:00,Push,Bench,6,80,8,,', // rare tijd: waarschuwing
    ].join('\n');
    const { rows, problems } = parseCsv(csv);
    expect(problems.map((p) => [p.line, p.kind, p.code])).toEqual([
      [2, 'error', 'emptyKg'],
      [3, 'error', 'emptyReps'],
      [4, 'error', 'badDate'],
      [5, 'warning', 'heavyKg'],
      [6, 'warning', 'manyReps'],
      [7, 'warning', 'badTime'],
    ]);
    expect(rows.map((r) => r.set)).toEqual([4, 5, 6]);
  });

  it('ontbrekende kolommen', () => {
    const { rows, missingColumns } = parseCsv('datum,oefening\n2026-11-04,Bench');
    expect(rows).toEqual([]);
    expect(missingColumns).toEqual(['kg', 'reps']);
  });

  it('nummert sets als de kolom leeg is', () => {
    const csv = [HEADER, '2026-11-04,,Push,Bench,,80,8,,', '2026-11-04,,Push,Bench,,80,7,,', '2026-11-04,,Push,Dips,,0,10,,'].join('\n');
    expect(parseCsv(csv).rows.map((r) => r.set)).toEqual([1, 2, 1]);
  });

  it('dubbele regel in hetzelfde bestand', () => {
    const line = '2026-11-04,,Push,Bench,1,80,8,,';
    const { rows, problems } = parseCsv([HEADER, line, line].join('\n'));
    expect(rows).toHaveLength(1);
    expect(problems[0]).toMatchObject({ line: 3, kind: 'warning', code: 'duplicateInFile' });
  });
});

describe('planImport', () => {
  const csv = [
    HEADER,
    '2026-11-04,,Push day,Bench press,1,80,8,,',
    '2026-11-04,,Push day,bench  PRESS,2,80,7,,',
    '2026-11-04,,Push day,Bench,3,80,6,,',
    '2026-11-04,,Legs,Squat,1,100,5,,',
    '2026-11-06,18:30,Push day,Dips,1,0,12,,',
  ].join('\n');
  const { rows } = parseCsv(csv);

  it('één sessie per (datum, training); ontbrekende tijd wordt 12:00 en gemarkeerd', () => {
    const plan = planImport(rows, empty);
    expect(plan.sessions.map((s) => [s.name, s.date, s.timeUnknown, s.rows.length])).toEqual([
      ['Push day', '2026-11-04', true, 3],
      ['Legs', '2026-11-04', true, 1],
      ['Push day', '2026-11-06', false, 1],
    ]);
    expect(plan.sessions[0].startedAt).toBe(toIso('2026-11-04', '12:00'));
    expect(plan.sessions[2].startedAt).toBe(toIso('2026-11-06', '18:30'));
  });

  it('namen hoofdletter- en spatie-ongevoelig koppelen, bestaande hergebruiken', () => {
    const existing: Exercise[] = [{ id: 'sq', name: 'Squat', defaultRestSec: 150, archived: false }];
    const plan = planImport(rows, { ...empty, exercises: existing });
    expect(plan.exercises.map((m) => [m.name, m.count, m.existingId ?? null])).toEqual([
      ['Bench', 1, null], ['Bench press', 2, null], ['Dips', 1, null], ['Squat', 1, 'sq'],
    ]);
    expect(plan.newExercises.sort()).toEqual(['Bench', 'Bench press', 'Dips']);
  });

  it('samenvoegen: Bench = Bench press', () => {
    const plan = planImport(rows, empty, { bench: 'Bench press' });
    expect(plan.exercises.find((m) => m.key === 'bench')?.targetName).toBe('Bench press');
    expect(plan.newExercises.sort()).toEqual(['Bench press', 'Dips', 'Squat']);
  });

  it('samenvoegen met een bestaande oefening', () => {
    const existing: Exercise[] = [{ id: 'bp', name: 'Bench Press', defaultRestSec: 150, archived: false }];
    const plan = planImport(rows, { ...empty, exercises: existing }, { bench: 'Bench Press' });
    expect(plan.exercises.find((m) => m.key === 'bench')?.existingId).toBe('bp');
    expect(plan.newExercises.sort()).toEqual(['Dips', 'Squat']);
  });

  it('regels die al bestaan worden overgeslagen', () => {
    const plan = planImport(rows, { ...empty, hashes: new Set([rows[0].hash, rows[1].hash]) });
    expect(plan.duplicates).toBe(2);
    expect(plan.rows).toHaveLength(3);
  });

  it('nieuwe regels bij een eerder geïmporteerde sessie komen in die sessie', () => {
    const prev: Session = { id: 'old', name: 'Push day', startedAt: toIso('2026-11-04', '12:00'), source: 'import', timeUnknown: true };
    const plan = planImport(rows, { ...empty, sessions: [prev] });
    expect(plan.sessions[0].existingId).toBe('old');
  });
});

import { backupReminder } from './backup';
describe('backupReminder', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  it('geen data, geen melding', () => expect(backupReminder(undefined, false, now, 14)).toBe(false));
  it('nooit een back-up', () => expect(backupReminder(undefined, true, now, 14)).toBeNull());
  it('recent', () => expect(backupReminder('2026-12-10T12:00:00Z', true, now, 14)).toBe(false));
  it('ouder dan 14 dagen', () => expect(backupReminder('2026-11-30T12:00:00Z', true, now, 14)).toBe(20));
});
