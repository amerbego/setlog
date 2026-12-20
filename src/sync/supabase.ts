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

export type LoginInput =
  | { kind: 'code'; code: string }
  | { kind: 'link'; tokenHash: string; type: 'magiclink' | 'signup' | 'email' };

/**
 * Wat de gebruiker plakt: de code uit de mail, of de hele inloglink.
 * Het gratis Supabase-plan stuurt alleen een link; tikken opent Safari
 * (niet de homescreen-app), dus de link kopiëren en hier plakken.
 */
export function parseLoginInput(raw: string): LoginInput | null {
  const s = raw.trim();
  const digits = s.replace(/\s/g, '');
  if (/^\d{6,10}$/.test(digits)) return { kind: 'code', code: digits };
  try {
    const url = new URL(s);
    const tokenHash = url.searchParams.get('token') ?? url.searchParams.get('token_hash');
    if (!tokenHash) return null;
    const t = url.searchParams.get('type');
    const type = t === 'signup' || t === 'magiclink' ? t : 'email';
    return { kind: 'link', tokenHash, type };
  } catch {
    return null;
  }
}

export async function verifyCode(email: string, input: LoginInput): Promise<SyncUser> {
  const auth = (await getClient()).auth;
  const { data, error } = input.kind === 'code'
    ? await auth.verifyOtp({ email, token: input.code, type: 'email' })
    : await auth.verifyOtp({ token_hash: input.tokenHash, type: input.type });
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
