/**
 * CSV-import (CLAUDE.md §5). Pure functies: tekst in, regels/plan uit.
 * Kolommen: datum,tijd,training,oefening,set,kg,reps,rust_sec,notitie
 */
import Papa from 'papaparse';
import { config } from '../config';
import type { Exercise, Session } from '../db/schema';
import { normalizeName } from './train';

export const REQUIRED_COLUMNS = ['datum', 'oefening', 'kg', 'reps'] as const;
export const OPTIONAL_COLUMNS = ['tijd', 'training', 'set', 'rust_sec', 'notitie'] as const;

export type ImportRow = {
  /** Regelnummer in het bestand (kopregel = 1). */
  line: number;
  date: string; // JJJJ-MM-DD
  time: string | null; // UU:MM
  training: string;
  exercise: string;
  set: number;
  kg: number;
  reps: number;
  restSec: number | null;
  note?: string;
  hash: string;
};

export type ProblemCode =
  | 'missingColumns' | 'emptyKg' | 'emptyReps' | 'badDate' | 'badTime' | 'badNumber'
  | 'heavyKg' | 'manyReps' | 'negative' | 'duplicateInFile' | 'badRow';

export type ImportProblem = {
  line: number;
  /** error = regel wordt overgeslagen; warning = regel komt wel binnen. */
  kind: 'error' | 'warning';
  code: ProblemCode;
  detail?: string;
};

export type ParseResult = { rows: ImportRow[]; problems: ImportProblem[]; missingColumns: string[] };

/* ── Hulpjes ──────────────────────────────────────────────── */

/** "82,5" en "82.5" → 82.5; "1.082,5" → 1082.5; leeg/ongeldig → null */
export function parseNumber(raw: string | undefined): number | null {
  const s = (raw ?? '').trim().replace(/\s/g, '');
  if (s === '') return null;
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

/** "2026-11-04", "4-11-2026", "4/11/2026", "04.11.2026" → "2026-11-04" */
export function parseDate(raw: string | undefined): string | null {
  const s = (raw ?? '').trim();
  let y: number, m: number, d: number;
  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) [y, m, d] = [+match[1], +match[2], +match[3]];
  else if ((match = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) [d, m, y] = [+match[1], +match[2], +match[3]];
  else return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "18:30", "8.05" → "18:30", "08:05"; leeg → null; ongeldig → undefined */
export function parseTime(raw: string | undefined): string | null | undefined {
  const s = (raw ?? '').trim();
  if (s === '') return null;
  const m = s.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return undefined;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

/** Korte, stabiele hash (cyrb53) als hex-tekst. */
export function hashString(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export function rowHash(r: Pick<ImportRow, 'date' | 'time' | 'training' | 'exercise' | 'set' | 'kg' | 'reps'>): string {
  return hashString([r.date, r.time ?? '', normalizeName(r.training), normalizeName(r.exercise), r.set, r.kg, r.reps].join('|'));
}

/* ── Lezen ────────────────────────────────────────────────── */

export function parseCsv(text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, '').trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  const columns = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((c) => !columns.includes(c));
  const problems: ImportProblem[] = [];
  if (missingColumns.length) {
    problems.push({ line: 1, kind: 'error', code: 'missingColumns', detail: missingColumns.join(', ') });
    return { rows: [], problems, missingColumns };
  }

  const rowsWithError = new Set<number>();
  for (const e of parsed.errors) {
    if (e.row == null) continue;
    rowsWithError.add(e.row);
    problems.push({ line: e.row + 2, kind: 'error', code: 'badRow', detail: e.message });
  }

  const rows: ImportRow[] = [];
  const setCounters = new Map<string, number>();
  const seen = new Set<string>();

  parsed.data.forEach((raw, i) => {
    const line = i + 2;
    if (rowsWithError.has(i)) return;
    const err = (code: ProblemCode, detail?: string) => problems.push({ line, kind: 'error', code, detail });
    const warn = (code: ProblemCode, detail?: string) => problems.push({ line, kind: 'warning', code, detail });

    const date = parseDate(raw.datum);
    if (!date) return err('badDate', raw.datum);
    const time = parseTime(raw.tijd);
    if (time === undefined) warn('badTime', raw.tijd);

    const exercise = (raw.oefening ?? '').trim();
    if (!exercise) return err('badRow', 'oefening');
    const training = (raw.training ?? '').trim();

    if (!(raw.kg ?? '').trim()) return err('emptyKg');
    if (!(raw.reps ?? '').trim()) return err('emptyReps');
    const kg = parseNumber(raw.kg);
    const reps = parseNumber(raw.reps);
    if (kg == null) return err('badNumber', raw.kg);
    if (reps == null || !Number.isInteger(reps)) return err('badNumber', raw.reps);
    if (kg < 0 || reps < 0) return err('negative');
    if (kg > config.importMaxKg) warn('heavyKg', String(kg));
    if (reps > config.importMaxReps) warn('manyReps', String(reps));

    const groupKey = `${date}|${normalizeName(training)}|${normalizeName(exercise)}`;
    const setRaw = parseNumber(raw.set);
    const set = setRaw != null && setRaw > 0 ? Math.round(setRaw) : (setCounters.get(groupKey) ?? 0) + 1;
    setCounters.set(groupKey, Math.max(setCounters.get(groupKey) ?? 0, set));

    const restRaw = parseNumber(raw.rust_sec);
    const restSec = restRaw != null && restRaw >= 0 ? Math.round(restRaw) : null;
    if ((raw.rust_sec ?? '').trim() && restSec == null) warn('badNumber', raw.rust_sec);

    const row = {
      line, date, time: time ?? null, training, exercise, set, kg, reps, restSec,
      note: (raw.notitie ?? '').trim() || undefined,
    };
    const hash = rowHash(row);
    if (seen.has(hash)) return warn('duplicateInFile');
    seen.add(hash);
    rows.push({ ...row, hash });
  });

  problems.sort((a, b) => a.line - b.line);
  return { rows, problems, missingColumns: [] };
}

/* ── Plan ─────────────────────────────────────────────────── */

/** Oefeningnaam in het bestand → waar hij heen gaat. */
export type ExerciseMapping = {
  key: string; // genormaliseerde naam uit het bestand
  name: string; // naam zoals in het bestand (eerste schrijfwijze)
  count: number; // aantal sets
  targetName: string; // naam na samenvoegen
  existingId?: string; // bestaande oefening die hergebruikt wordt
};

export type PlannedSession = {
  key: string;
  name: string;
  date: string;
  startedAt: string;
  timeUnknown: boolean;
  existingId?: string;
  rows: ImportRow[];
};

export type ImportPlan = {
  sessions: PlannedSession[];
  exercises: ExerciseMapping[];
  /** Namen van oefeningen die nieuw worden aangemaakt. */
  newExercises: string[];
  rows: ImportRow[];
  duplicates: number;
};

/** Lokale datum + tijd → ISO. */
export function toIso(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
}

export function sessionKey(date: string, training: string): string {
  return `${date}|${normalizeName(training)}`;
}

/**
 * Wat er bij importeren gebeurt, zonder iets op te slaan.
 * merges: genormaliseerde naam uit het bestand → naam waarmee samengevoegd wordt.
 */
export function planImport(
  rows: ImportRow[],
  existing: { exercises: Exercise[]; sessions: Session[]; hashes: Set<string> },
  merges: Record<string, string> = {},
  fallbackTraining = 'Training',
): ImportPlan {
  const fresh = rows.filter((r) => !existing.hashes.has(r.hash));

  // Oefeningen
  const byNorm = new Map(existing.exercises.map((e) => [normalizeName(e.name), e]));
  const mappings = new Map<string, ExerciseMapping>();
  for (const r of rows) {
    const key = normalizeName(r.exercise);
    const m = mappings.get(key);
    if (m) { m.count += 1; continue; }
    mappings.set(key, { key, name: r.exercise, count: 1, targetName: r.exercise });
  }
  for (const m of mappings.values()) {
    // Samenvoegen mag doorverwijzen (A → B → C), maar niet in een kring.
    let target = m.key;
    const visited = new Set<string>();
    while (merges[target] && !visited.has(target)) {
      visited.add(target);
      target = normalizeName(merges[target]);
    }
    const ex = byNorm.get(target);
    m.targetName = ex?.name ?? mappings.get(target)?.name ?? merges[m.key] ?? m.name;
    m.existingId = ex?.id;
  }
  const newExercises = [...new Set(
    [...mappings.values()]
      .filter((m) => !m.existingId && fresh.some((r) => normalizeName(r.exercise) === m.key))
      .map((m) => m.targetName),
  )];

  // Sessies: één per (datum, training)
  const existingImport = new Map(
    existing.sessions
      .filter((s) => s.source === 'import')
      .map((s) => [sessionKey(localDate(s.startedAt), s.name), s]),
  );
  const sessions = new Map<string, PlannedSession>();
  for (const r of fresh) {
    const name = r.training || fallbackTraining;
    const key = sessionKey(r.date, name);
    let s = sessions.get(key);
    if (!s) {
      const prev = existingImport.get(key);
      s = {
        key, name, date: r.date,
        startedAt: prev?.startedAt ?? toIso(r.date, r.time ?? config.importDefaultTime),
        timeUnknown: prev ? !!prev.timeUnknown : !r.time,
        existingId: prev?.id,
        rows: [],
      };
      sessions.set(key, s);
    }
    if (!s.existingId && s.timeUnknown && r.time) {
      s.startedAt = toIso(r.date, r.time);
      s.timeUnknown = false;
    }
    s.rows.push(r);
  }

  return {
    sessions: [...sessions.values()].sort((a, b) => a.startedAt.localeCompare(b.startedAt)),
    exercises: [...mappings.values()].sort((a, b) => a.name.localeCompare(b.name, 'nl')),
    newExercises,
    rows: fresh,
    duplicates: rows.length - fresh.length,
  };
}


function localDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
