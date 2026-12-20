import { useState } from 'preact/hooks';
import { FileButton } from '../components/FileButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { TextButton } from '../components/TextButton';
import { TopBar } from '../components/TopBar';
import { ValueRow } from '../components/ValueRow';
import { restoreBackup } from '../db/backup';
import { t } from '../i18n/nl';
import { formatInt, formatShortDate } from '../lib/format';
import { parseBackup, summarize, type Backup } from '../logic/backup';
import { href, routes } from '../router/router';
import { syncNow } from '../sync';

export function Restore() {
  const [backup, setBackup] = useState<Backup | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const read = async (f: File) => {
    const r = parseBackup(await f.text());
    if (r.ok) { setBackup(r.backup); setMessage(null); }
    else { setBackup(null); setMessage(t.restore.errors[r.error]); }
  };
  const apply = async (mode: 'merge' | 'replace') => {
    if (!backup) return;
    if (mode === 'replace' && !confirm(t.restore.replaceConfirm)) return;
    await restoreBackup(backup, mode);
    void syncNow();
    setDone(true);
  };

  const n = backup ? summarize(backup.data) : null;
  const exported = backup ? new Date(backup.exportedAt) : null;

  return (
    <Screen>
      <TopBar title="" backHref={routes.settings} />
      <h1 class="t-h1 mt-6">{t.restore.title}</h1>
      {done ? (
        <>
          <p class="t-body mt-8">{t.restore.done}</p>
          <div class="spacer" />
          <div class="mt-8"><PrimaryButton label={t.importer.toHome} href={href(routes.home)} /></div>
        </>
      ) : (
        <>
          <div class="mt-8">
            <FileButton label={t.restore.chooseFile} accept=".json,application/json" onFile={read} />
          </div>
          {message ? <p class="t-body mt-4">{message}</p> : null}
          {n && exported ? (
            <>
              <div class="mt-8">
                <ValueRow label={t.restore.exportedAt} value={`${formatShortDate(exported)} ${exported.getFullYear()}`} />
                <ValueRow label={t.restore.exercises} value={formatInt(n.exercises)} />
                <ValueRow label={t.restore.templates} value={formatInt(n.templates)} />
                <ValueRow label={t.restore.sessions} value={formatInt(n.sessions)} />
                <ValueRow label={t.restore.sets} value={formatInt(n.sets)} />
              </div>
              <div class="spacer" />
              <div class="sheet__actions mt-8">
                <PrimaryButton label={t.restore.merge} onClick={() => apply('merge')} />
                <TextButton label={t.restore.replace} muted onClick={() => apply('replace')} />
              </div>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
