/**
 * Supabase: inloggen met een e-mailcode en de Remote voor de sync-motor.
 * supabase-js wordt pas geladen als het nodig is (kleinere start).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';
import type { PulledRow, Remote, RemoteRow } from './engine';

let clientPromise: Promise<SupabaseClient> | null = null;

export function getClient(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(config.supabase.url, config.supabase.publishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'setlog-auth' },
      }));
  }
  return clientPromise;
}

/** Heeft dit apparaat ooit ingelogd? (zonder supabase-js te laden) */
export function hasStoredSession(): boolean {
  try {
    return !!localStorage.getItem('setlog-auth');
  } catch {
    return false;
  }
}

export type SyncUser = { id: string; email: string };

export async function currentUser(): Promise<SyncUser | null> {
  if (!hasStoredSession()) return null;
  const { data } = await (await getClient()).auth.getSession();
  const u = data.session?.user;
  return u ? { id: u.id, email: u.email ?? '' } : null;
}

/** Stuurt een inlogcode naar het e-mailadres. */
export async function sendCode(email: string): Promise<void> {
  const { error } = await (await getClient()).auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string): Promise<SyncUser> {
  const { data, error } = await (await getClient()).auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
  const u = data.user!;
  return { id: u.id, email: u.email ?? email };
}

export async function signOut(): Promise<void> {
  await (await getClient()).auth.signOut();
}

const COLUMNS = 'kind,id,data,updated_at,deleted,server_updated_at';

export function supabaseRemote(client: SupabaseClient, userId: string): Remote {
  return {
    async push(rows: RemoteRow[]) {
      const { error } = await client
        .from('records')
        .upsert(rows.map((r) => ({ ...r, user_id: userId })), { onConflict: 'user_id,kind,id' });
      if (error) throw error;
    },
    async pull(since: string | null, limit: number) {
      let q = client.from('records').select(COLUMNS).order('server_updated_at', { ascending: true }).limit(limit);
      if (since) q = q.gt('server_updated_at', since);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as PulledRow[];
    },
  };
}
