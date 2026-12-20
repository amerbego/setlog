/**
 * Planner: wanneer er gesynchroniseerd wordt, en de status voor de UI.
 * Bij openen, terugkomen in de app, weggaan, online komen, elke paar
 * minuten, en op verzoek (KLAAR, import, terugzetten, knop).
 */
import { config } from '../config';
import { getActive, getMeta, notifyDataChanged, setMeta } from '../db/repo';
import { isDemoDatabase } from '../db/schema';
import { resetSyncState, syncOnce } from './engine';
import { currentUser, getClient, hasStoredSession, signOut as supabaseSignOut, supabaseRemote, type SyncUser } from './supabase';

export type SyncStatus =
  | { state: 'off' }
  | { state: 'idle' | 'syncing'; user: SyncUser; lastSyncAt?: string }
  | { state: 'offline'; user: SyncUser; lastSyncAt?: string }
  | { state: 'error'; user: SyncUser; lastSyncAt?: string; message: string };

let status: SyncStatus = { state: 'off' };
const listeners = new Set<(s: SyncStatus) => void>();
let running: Promise<void> | null = null;
let again = false;

function set(next: SyncStatus) {
  status = next;
  listeners.forEach((l) => l(status));
}

export function getSyncStatus(): SyncStatus {
  return status;
}

export function onSyncStatus(listener: (s: SyncStatus) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const LAST = 'lastSyncAt';
const USER = 'syncUserId';

async function run(): Promise<void> {
  // Demo-data gaat nooit naar de server.
  if (isDemoDatabase()) return set({ state: 'off' });
  const user = await currentUser();
  if (!user) return set({ state: 'off' });
  const lastSyncAt = await getMeta<string>(LAST);
  if (typeof navigator !== 'undefined' && !navigator.onLine) return set({ state: 'offline', user, lastSyncAt });

  // Ander account dan de vorige keer: alles opnieuw.
  if ((await getMeta<string>(USER)) !== user.id) {
    await resetSyncState();
    await setMeta(USER, user.id);
  }

  set({ state: 'syncing', user, lastSyncAt });
  try {
    const active = await getActive();
    const result = await syncOnce(supabaseRemote(await getClient(), user.id), { excludeSessionId: active?.sessionId });
    const now = new Date().toISOString();
    await setMeta(LAST, now);
    set({ state: 'idle', user, lastSyncAt: now });
    if (result.changed > 0) notifyDataChanged();
  } catch (e) {
    set({ state: 'error', user, lastSyncAt, message: (e as Error).message || String(e) });
  }
}

/** Synchroniseert nu (of direct na de lopende ronde). */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

let started = false;
/** Eén keer aanroepen bij het starten van de app. */
export function startSync(): void {
  if (started) return;
  started = true;
  if (hasStoredSession()) void syncNow();
  document.addEventListener('visibilitychange', () => {
    if (hasStoredSession()) void syncNow(); // terugkomen én weggaan
  });
  window.addEventListener('online', () => { if (hasStoredSession()) void syncNow(); });
  window.setInterval(() => {
    if (hasStoredSession() && document.visibilityState === 'visible') void syncNow();
  }, config.syncIntervalMs);
}

/** Na inloggen: meteen synchroniseren. */
export async function afterSignIn(): Promise<void> {
  await syncNow();
}

export async function signOut(): Promise<void> {
  await supabaseSignOut();
  await setMeta(USER, undefined);
  set({ state: 'off' });
}
