import { useEffect, useState } from 'preact/hooks';
import { ListRow } from '../components/ListRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { TextButton } from '../components/TextButton';
import { TextField } from '../components/TextField';
import { isDemoDatabase } from '../db/schema';
import { usePrefs } from '../hooks/usePrefs';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { t } from '../i18n/nl';
import { formatShortDate } from '../lib/format';
import { afterSignIn, signOut, syncNow } from '../sync';
import {
  clearRecovery, currentUser, pendingRecovery, sendPasswordMail, setPassword, signIn, signUp,
} from '../sync/supabase';

function when(iso: string): string {
  const d = new Date(iso);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return new Date().toDateString() === d.toDateString() ? time : `${formatShortDate(d)} ${time}`;
}

/** Supabase-fout → Nederlandse zin. */
function explain(e: unknown): string {
  const err = e as { code?: string; message?: string; name?: string };
  const errors = t.account.errors as Record<string, string>;
  if (err?.code && errors[err.code]) return errors[err.code];
  if (/database error saving new user/i.test(err?.message ?? '')) return errors.unexpected_failure;
  if (/fetch|network/i.test(err?.message ?? '')) return errors.network;
  return t.account.failed(err?.message ?? String(e));
}

/** Profiel → Account: inloggen met e-mail + wachtwoord, wachtwoord instellen, sync-status. */
export function AccountSection() {
  usePrefs(); // opnieuw tekenen als de demo-schakelaar omgaat
  const status = useSyncStatus();
  const [email, setEmail] = useState('');
  const [password, setPw] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState(pendingRecovery());
  const [changing, setChanging] = useState(false);

  useEffect(() => { void currentUser().then((u) => { if (u) void syncNow(); }); }, []);

  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try { await fn(); } catch (e) { setMessage(explain(e)); } finally { setBusy(false); }
  };

  if (isDemoDatabase()) return <p class="t-body-sm c-muted">{t.account.demoOff}</p>;

  // Nieuw wachtwoord kiezen (na de link uit de mail, of via "wijzigen").
  if (recovery || changing) {
    return (
      <form class="stack-3" onSubmit={(e) => {
        e.preventDefault();
        attempt(async () => {
          await setPassword(password);
          clearRecovery();
          setRecovery(false);
          setChanging(false);
          setPw('');
          setMessage(t.account.passwordSaved);
          await afterSignIn();
        });
      }}>
        <p class="t-body">{t.account.choosePassword}</p>
        <TextField kind="password-new" label={t.account.newPassword} value={password} onInput={setPw} autoFocus />
        <PrimaryButton label={t.account.savePassword} submit disabled={busy || password.length < 8} />
        {message ? <p class="t-body-sm" role="status">{message}</p> : null}
      </form>
    );
  }

  if (status.state === 'off') {
    return (
      <form class="stack-3" onSubmit={(e) => {
        e.preventDefault();
        if (!email.trim() || !password) { setMessage(t.account.fillBoth); return; }
        attempt(async () => { await signIn(email.trim(), password); setPw(''); await afterSignIn(); });
      }}>
        <p class="t-body-sm c-muted">{t.account.intro}</p>
        <TextField kind="email" label={t.account.email} placeholder={t.account.emailPlaceholder} value={email} onInput={setEmail} />
        <TextField kind="password-current" label={t.account.password} value={password} onInput={setPw} />
        <PrimaryButton label={busy ? t.account.syncing : t.account.signIn} submit disabled={busy} />
        <div class="account__links">
          <TextButton label={t.account.forgot} muted onClick={() => {
            if (!email.trim()) { setMessage(t.account.fillEmail); return; }
            attempt(async () => { await sendPasswordMail(email.trim()); setMessage(t.account.mailSent(email.trim())); });
          }} />
          <TextButton label={t.account.signUp} muted onClick={() => {
            if (!email.trim() || !password) { setMessage(t.account.fillBoth); return; }
            attempt(async () => {
              const r = await signUp(email.trim(), password);
              if (r.needsConfirm) setMessage(t.account.confirmSent);
              else await afterSignIn();
            });
          }} />
        </div>
        {message ? <p class="t-body-sm" role="status">{message}</p> : null}
      </form>
    );
  }

  const value =
    status.state === 'syncing' ? t.account.syncing
      : status.state === 'offline' ? t.account.offline
        : status.state === 'error' ? t.account.error(status.message)
          : status.lastSyncAt ? t.account.last(when(status.lastSyncAt)) : t.account.never;
  return (
    <div>
      <ListRow label={t.account.now} detail={`${t.account.signedInAs(status.user.email)} · ${value}`} onClick={() => void syncNow()} />
      <ListRow label={t.account.changePassword} onClick={() => { setMessage(null); setChanging(true); }} />
      <ListRow label={t.account.signOut} muted chevron={false} onClick={() => { if (confirm(t.account.signOutConfirm)) void signOut(); }} />
      {message ? <p class="t-body-sm mt-3" role="status">{message}</p> : null}
    </div>
  );
}
