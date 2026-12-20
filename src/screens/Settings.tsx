import { useState } from 'preact/hooks';
import { ListRow } from '../components/ListRow';
import { Screen } from '../components/Screen';
import { TopBar } from '../components/TopBar';
import { createBackup, getLastBackupAt, setLastBackupAt, wipeAll } from '../db/backup';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { saveFile } from '../lib/download';
import { formatShortDate } from '../lib/format';
import { backupFileName } from '../logic/backup';
import { href, routes } from '../router/router';
import { syncNow } from '../sync';
import { SyncSection } from './SyncSection';

export function Settings() {
  const [lastBackup, reload] = useLoad(getLastBackupAt);
  const [message, setMessage] = useState<string | null>(null);

  const backup = async () => {
    const now = new Date();
    const data = await createBackup(now);
    const saved = await saveFile(JSON.stringify(data, null, 2), backupFileName(now), 'application/json', t.backup.shareTitle);
    if (!saved) return;
    await setLastBackupAt(now.toISOString());
    setMessage(t.settings.backupDone);
    reload();
  };
  const wipe = async () => {
    if (!confirm(t.settings.wipeConfirm1) || !confirm(t.settings.wipeConfirm2)) return;
    await wipeAll();
    void syncNow();
    setMessage(t.settings.wiped);
    reload();
  };

  return (
    <Screen>
      <TopBar title="" backHref={routes.train} />
      <h1 class="t-h1 mt-6">{t.settings.title}</h1>
      <div class="mt-8">
        <ListRow label={t.exercises.title} href={href(routes.exercises)} />
        <ListRow label={t.templates.title} href={href(routes.templates)} />
      </div>
      <h2 class="t-label t-label-strong c-muted mt-12">{t.sync.title}</h2>
      <div class="mt-3"><SyncSection /></div>
      <h2 class="t-label t-label-strong c-muted mt-12">{t.settings.data}</h2>
      <div class="mt-3">
        <ListRow
          label={t.settings.backup}
          detail={lastBackup ? t.settings.lastBackup(formatShortDate(new Date(lastBackup))) : t.settings.neverBackedUp}
          onClick={backup}
        />
        <ListRow label={t.settings.restore} href={href(routes.restore)} />
        <ListRow label={t.settings.import} href={href(routes.import)} />
        <ListRow label={t.settings.wipe} muted chevron={false} onClick={wipe} />
      </div>
      {message ? <p class="t-body mt-6" role="status">{message}</p> : null}
    </Screen>
  );
}
