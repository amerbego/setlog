import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb';

/* ── Types (zie CLAUDE.md §3) ─────────────────────────────── */

/** Velden voor synchronisatie (CLAUDE.md §6a). Gezet door repo/stamp, nooit met de hand. */
export type Syncable = {
  /** Laatste wijziging (ISO, klok van het apparaat). */
  updatedAt?: string;
  /** Verwijderd (tombstone), zodat het ook op andere apparaten verdwijnt. */
  deleted?: boolean;
  /** 1 = lokaal gewijzigd en nog niet naar de server. Ontbreekt als het schoon is. */
  dirty?: 1;
};

export type Exercise = Syncable & {
  id: string;
  name: string;
  muscleGroup?: string;
  defaultRestSec: number;
  archived: boolean;
};

export type TemplateItem = { exerciseId: string; targetSets: number; targetReps: number };

export type Template = Syncable & {
  id: string;
  name: string;
  /** Volgorde in het schema (push → pull → legs). */
  order: number;
  items: TemplateItem[];
};

export type Session = Syncable & {
  id: string;
  templateId?: string;
  name: string;
  startedAt: string;
  endedAt?: string;
  note?: string;
  source: 'app' | 'import';
  /** Tijd onbekend bij import (12:00 ingevuld): de tijdstip-analyse slaat deze over. */
  timeUnknown?: boolean;
};

export type SetEntry = Syncable & {
  id: string;
  sessionId: string;
  exerciseId: string;
  order: number;
  kg: number;
  reps: number;
  completedAt?: string;
  restAfterSec?: number;
  note?: string;
  /** Hash van de importregel, om dubbel importeren te voorkomen. */
  importHash?: string;
};

/** Toestand van de lopende training, zodat hij het sluiten van de app overleeft. */
export type ActiveWorkout = {
  sessionId: string;
  /** Oefeningen in deze training, in volgorde. */
  exerciseIds: string[];
  /** Index in exerciseIds van de oefening op het scherm. */
  current: number;
  /** Rusttimer: hoort bij de laatst opgeslagen set. */
  timer?: {
    setId: string;
    startedAt: string;
    targetSec: number;
    /** Gezet bij STOP: de rust is dan voorbij. */
    stoppedAt?: string;
  };
  /** Laatst ingestelde waarden per oefening. */
  draft: Record<string, { kg: number; reps: number }>;
};

export type MetaValue = {
  key: string;
  value: unknown;
};

export interface SetlogDB extends DBSchema {
  exercises: { key: string; value: Exercise; indexes: { byName: string; byDirty: number } };
  templates: { key: string; value: Template; indexes: { byDirty: number } };
  sessions: { key: string; value: Session; indexes: { byStartedAt: string; byDirty: number } };
  sets: { key: string; value: SetEntry; indexes: { bySession: string; byExercise: string; byImportHash: string; byDirty: number } };
  meta: { key: string; value: MetaValue };
}

/* ── Versie en migraties ──────────────────────────────────── */

export const DB_NAME = 'setlog';
/** Demo-modus gebruikt een eigen database: voorbeelddata raakt nooit echte data. */
export const DEMO_DB_NAME = 'setlog-demo';
let dbName = DB_NAME;
export function useDemoDatabase(on: boolean): void {
  const next = on ? DEMO_DB_NAME : DB_NAME;
  if (next === dbName) return;
  dbName = next;
  if (dbPromise) void dbPromise.then((db) => db.close());
  dbPromise = null;
}
export function isDemoDatabase(): boolean {
  return dbName === DEMO_DB_NAME;
}
/** Verhoog bij elke schemawijziging en voeg een migratie toe. */
export const DB_VERSION = 3;

/** Stores die gesynchroniseerd worden. */
export const SYNC_STORES = ['exercises', 'templates', 'sessions', 'sets'] as const;
export type SyncStore = (typeof SYNC_STORES)[number];

type Db = IDBPDatabase<SetlogDB>;
type UpgradeTx = IDBPTransaction<SetlogDB, StoreNames<SetlogDB>[], 'versionchange'>;

/**
 * migrations[n] brengt de database van versie n naar n + 1.
 * Bestaande migraties nooit aanpassen, alleen nieuwe toevoegen.
 */
const migrations: ((db: Db, tx: UpgradeTx) => void)[] = [
  // 0 → 1: eerste schema
  (db) => {
    const exercises = db.createObjectStore('exercises', { keyPath: 'id' });
    exercises.createIndex('byName', 'name');
    db.createObjectStore('templates', { keyPath: 'id' });
    const sessions = db.createObjectStore('sessions', { keyPath: 'id' });
    sessions.createIndex('byStartedAt', 'startedAt');
    const sets = db.createObjectStore('sets', { keyPath: 'id' });
    sets.createIndex('bySession', 'sessionId');
    sets.createIndex('byExercise', 'exerciseId');
    db.createObjectStore('meta', { keyPath: 'key' });
  },
  // 1 → 2: hash per importregel (dubbel-detectie)
  (_db, tx) => {
    tx.objectStore('sets').createIndex('byImportHash', 'importHash');
  },
  // 2 → 3: synchronisatie. Index op dirty; bestaande data markeren zodat de eerste sync alles meeneemt.
  (_db, tx) => {
    const now = new Date().toISOString();
    for (const name of SYNC_STORES) {
      const store = tx.objectStore(name);
      store.createIndex('byDirty', 'dirty');
      store.openCursor().then(async function mark(cursor): Promise<void> {
        if (!cursor) return;
        await cursor.update({ ...cursor.value, updatedAt: cursor.value.updatedAt ?? now, dirty: 1 });
        return mark(await cursor.continue());
      });
    }
  },
];

if (migrations.length !== DB_VERSION) {
  throw new Error('DB_VERSION en het aantal migraties lopen uiteen');
}

let dbPromise: Promise<Db> | null = null;

export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = openDB<SetlogDB>(dbName, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, tx) {
        for (let v = oldVersion; v < DB_VERSION; v++) migrations[v](db, tx);
      },
    });
  }
  return dbPromise;
}

/** Alleen voor tests: verbinding sluiten en vergeten. */
export async function resetDbConnection(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // Zonder https (bijv. via het lokale netwerk) bestaat randomUUID niet.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
