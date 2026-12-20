/**
 * Synchronisatie-motor (CLAUDE.md §6a): lokaal eerst, Supabase als kopie.
 * 1. Lokale wijzigingen (dirty) pushen.
 * 2. Wijzigingen van de server sinds de vorige ronde ophalen.
 * Conflict: nieuwste updatedAt wint, per record.
 */
import { config } from '../config';
import { getMeta, setMeta } from '../db/repo';
import { getDb, SYNC_STORES, type SyncStore, type Syncable } from '../db/schema';

export type RemoteRow = {
  kind: SyncStore;
  id: string;
  data: Record<string, unknown>;
  updated_at: string;
  deleted: boolean;
};

export type PulledRow = RemoteRow & { server_updated_at: string };

/** De server, los van Supabase zodat de motor te testen is. */
export interface Remote {
  /** Upsert; de server negeert een versie die ouder is dan wat hij al heeft. */
  push(rows: RemoteRow[]): Promise<void>;
  /** Rijen met server_updated_at > since (of alles), oplopend gesorteerd. */
  pull(since: string | null, limit: number): Promise<PulledRow[]>;
}

export type SyncResult = { pushed: number; pulled: number; changed: number };

const CURSOR = 'syncCursor';

type AnyRecord = Syncable & { id: string; sessionId?: string };

/** Record → rij voor de server (zonder lokale administratie). */
export function toRow(kind: SyncStore, r: AnyRecord, now: string): RemoteRow {
  const { dirty: _d, updatedAt, deleted, ...data } = r;
  return { kind, id: r.id, data, updated_at: updatedAt ?? now, deleted: !!deleted };
}

/** Rij van de server → lokaal record (schoon, niet dirty). */
export function fromRow(row: RemoteRow): AnyRecord {
  return {
    ...(row.data as AnyRecord),
    id: row.id,
    updatedAt: row.updated_at,
    ...(row.deleted ? { deleted: true } : {}),
  };
}

/** Moet de rij van de server de lokale versie vervangen? */
export function remoteWins(local: AnyRecord | undefined, row: RemoteRow): boolean {
  if (!local) return true;
  if (local.updatedAt === row.updated_at && !local.dirty) return false; // al gelijk
  if (local.dirty && (local.updatedAt ?? '') > row.updated_at) return false; // lokaal nieuwer
  return true;
}

export async function syncOnce(remote: Remote, opts: { excludeSessionId?: string } = {}): Promise<SyncResult> {
  const db = await getDb();
  const now = new Date().toISOString();
  const batch = config.syncBatchSize;

  /* 1. Pushen */
  let pushed = 0;
  for (const kind of SYNC_STORES) {
    const dirty = (await db.getAllFromIndex(kind, 'byDirty', 1)) as AnyRecord[];
    // Een lopende training gaat pas na KLAAR naar de server.
    const todo = dirty.filter((r) =>
      !opts.excludeSessionId ||
      (kind === 'sessions' ? r.id !== opts.excludeSessionId : kind === 'sets' ? r.sessionId !== opts.excludeSessionId : true));
    for (let i = 0; i < todo.length; i += batch) {
      const chunk = todo.slice(i, i + batch);
      await remote.push(chunk.map((r) => toRow(kind, r, now)));
      // Alleen schoonmaken als het record intussen niet opnieuw gewijzigd is.
      const tx = db.transaction(kind, 'readwrite');
      for (const r of chunk) {
        const cur = (await tx.store.get(r.id)) as AnyRecord | undefined;
        if (cur && cur.dirty && cur.updatedAt === r.updatedAt) {
          const { dirty: _d, ...clean } = cur;
          await tx.store.put(clean as never);
        }
      }
      await tx.done;
      pushed += chunk.length;
    }
  }

  /* 2. Ophalen */
  const cursor = await getMeta<string>(CURSOR);
  let since = cursor ? new Date(new Date(cursor).getTime() - config.syncOverlapMs).toISOString() : null;
  let newest = cursor ?? null;
  let pulled = 0;
  let changed = 0;
  for (;;) {
    const rows = await remote.pull(since, batch);
    if (rows.length === 0) break;
    const kinds = [...new Set(rows.map((r) => r.kind))];
    const tx = db.transaction(kinds, 'readwrite');
    for (const row of rows) {
      const store = tx.objectStore(row.kind);
      const local = (await store.get(row.id)) as AnyRecord | undefined;
      if (remoteWins(local, row)) {
        await store.put(fromRow(row) as never);
        changed += 1;
      }
    }
    await tx.done;
    pulled += rows.length;
    since = rows[rows.length - 1].server_updated_at;
    if (!newest || since > newest) newest = since;
    if (rows.length < batch) break;
  }
  if (newest) await setMeta(CURSOR, newest);
  return { pushed, pulled, changed };
}

/** Na uitloggen of van account wisselen: alles opnieuw ophalen en pushen. */
export async function resetSyncState(): Promise<void> {
  await setMeta(CURSOR, undefined);
  const db = await getDb();
  for (const kind of SYNC_STORES) {
    const tx = db.transaction(kind, 'readwrite');
    for (const r of (await tx.store.getAll()) as AnyRecord[]) {
      if (!r.dirty) await tx.store.put({ ...r, dirty: 1 } as never);
    }
    await tx.done;
  }
}
