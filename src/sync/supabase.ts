/**
 * Supabase: inloggen met e-mail + wachtwoord en de Remote voor de sync-motor.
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

/** Inloggen met e-mail en wachtwoord (werkt ook in de homescreen-app). */
export async function signIn(email: string, password: string): Promise<SyncUser> {
  const { data, error } = await (await getClient()).auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { id: data.user.id, email: data.user.email ?? email };
}

/** Account maken. Supabase stuurt een bevestigingsmail; daarna inloggen. */
export async function signUp(email: string, password: string): Promise<{ needsConfirm: boolean }> {
  const { data, error } = await (await getClient()).auth.signUp({ email, password, options: { emailRedirectTo: appUrl() } });
  if (error) throw error;
  return { needsConfirm: !data.session };
}

/**
 * Mail met een link om een (nieuw) wachtwoord in te stellen. De link mag
 * in Safari openen: daar vraagt de app om het nieuwe wachtwoord.
 */
export async function sendPasswordMail(email: string): Promise<void> {
  const { error } = await (await getClient()).auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
  if (error) throw error;
}

export async function setPassword(password: string): Promise<void> {
  const { error } = await (await getClient()).auth.updateUser({ password });
  if (error) throw error;
}

/** Adres van de app zelf (zonder #route), voor links in mails. */
export function appUrl(): string {
  return location.origin + location.pathname;
}

const RECOVERY = 'setlog-recovery';

/**
 * Komt de app binnen via een link uit een mail (#access_token=…)? Dan de
 * sessie overnemen en naar Profiel. Geeft true bij een wachtwoord-link.
 */
export async function handleAuthRedirect(): Promise<void> {
  const hash = location.hash.replace(/^#/, '');
  if (!/(^|&)(access_token|error_description)=/.test(hash)) return;
  const params = new URLSearchParams(hash);
  const client = await getClient();
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (access_token && refresh_token) {
    await client.auth.setSession({ access_token, refresh_token });
    if (params.get('type') === 'recovery') sessionStorage.setItem(RECOVERY, '1');
  }
  history.replaceState(null, '', `${appUrl()}#/profile`);
}

/** Na een wachtwoord-link: één keer om een nieuw wachtwoord vragen. */
export function pendingRecovery(): boolean {
  return sessionStorage.getItem(RECOVERY) === '1';
}
export function clearRecovery(): void {
  sessionStorage.removeItem(RECOVERY);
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
