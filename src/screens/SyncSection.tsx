import { useEffect, useState } from 'preact/hooks';
import { ListRow } from '../components/ListRow';
import { TextButton } from '../components/TextButton';
import { TextField } from '../components/TextField';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { t } from '../i18n/nl';
import { formatShortDate } from '../lib/format';
import { afterSignIn, signOut, syncNow } from '../sync';
import { currentUser, parseLoginInput, sendCode, verifyCode } from '../sync/supabase';

function when(iso: string): string {
  const d = new Date(iso);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return new Date().toDateString() === d.toDateString() ? time : `${formatShortDate(d)} ${time}`;
}

/** Instellingen → Synchroniseren: inloggen met e-mailcode, status, nu syncen. */
export function SyncSection() {
  const status = useSyncStatus();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Status ophalen als je al ingelogd was.
  useEffect(() => { void currentUser().then((u) => { if (u) void syncNow(); }); }, []);

  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try { await fn(); } catch (e) { setMessage(t.sync.failed((e as Error).message)); } finally { setBusy(false); }
  };

  if (status.state === 'off') {
    if (!sentTo) {
      return (
        <form class="stack-3" onSubmit={(e) => { e.preventDefault(); if (email.trim()) attempt(async () => { await sendCode(email.trim()); setSentTo(email.trim()); }); }}>
          <div class="inline-form">
            <TextField label={t.sync.email} placeholder={t.sync.emailPlaceholder} value={email} onInput={setEmail} inputMode="email" />
            <TextButton label={t.sync.sendCode} submit />
          </div>
          {message ? <p class="t-body-sm" role="status">{message}</p> : null}
          {busy ? <p class="t-body-sm c-muted">{t.sync.syncing}</p> : null}
        </form>
      );
    }
    return (
      <form class="stack-3" onSubmit={(e) => {
        e.preventDefault();
        const input = parseLoginInput(code);
        if (!input) { setMessage(t.sync.badInput); return; }
        attempt(async () => { await verifyCode(sentTo, input); await afterSignIn(); });
      }}>
        <p class="t-body-sm c-muted">{t.sync.codeSent(sentTo)}</p>
        <div class="inline-form">
          <TextField label={t.sync.code} value={code} onInput={setCode} autoFocus />
          <TextButton label={t.sync.signIn} submit />
        </div>
        <TextButton label={t.sync.otherEmail} muted onClick={() => { setSentTo(null); setCode(''); }} />
        {message ? <p class="t-body-sm" role="status">{message}</p> : null}
      </form>
    );
  }

  const value =
    status.state === 'syncing' ? t.sync.syncing
      : status.state === 'offline' ? t.sync.offline
        : status.state === 'error' ? t.sync.error(status.message)
          : status.lastSyncAt ? t.sync.last(when(status.lastSyncAt)) : t.sync.never;
  return (
    <div>
      <ListRow label={t.sync.now} detail={`${t.sync.signedInAs(status.user.email)} · ${value}`} onClick={() => void syncNow()} />
      <ListRow label={t.sync.signOut} muted chevron={false} onClick={() => { if (confirm(t.sync.signOutConfirm)) void signOut(); }} />
    </div>
  );
}
