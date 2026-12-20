import { useState } from 'preact/hooks';
import { Card } from '../components/Card';
import { ListRow } from '../components/ListRow';
import { Screen } from '../components/Screen';
import { SegmentedControl } from '../components/SegmentedControl';
import { Stepper } from '../components/Stepper';
import { TextField } from '../components/TextField';
import { Toggle } from '../components/Toggle';
import { config } from '../config';
import { createBackup, getLastBackupAt, setLastBackupAt, wipeAll } from '../db/backup';
import { setDemoMode } from '../demo';
import { useLoad } from '../hooks/useLoad';
import { usePrefs } from '../hooks/usePrefs';
import { t } from '../i18n/nl';
import { saveFile } from '../lib/download';
import { formatShortDate } from '../lib/format';
import { setPrefs, type Theme } from '../lib/prefs';
import { backupFileName } from '../logic/backup';
import { href, routes } from '../router/router';
import { syncNow } from '../sync';
import { AccountSection } from './AccountSection';

export function Profile() {
  const prefs = usePrefs();
  const [lastBackup, reload] = useLoad(getLastBackupAt, [prefs.demo]);
  const [message, setMessage] = useState<string | null>(null);
  const [name, setName] = useState(prefs.name);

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
    <Screen nav={routes.profile}>
      <h1 class="t-h1 screen__title">{t.profile.title}</h1>

      <h2 class="t-label c-muted section-label">{t.profile.account}</h2>
      <Card><AccountSection /></Card>

      <h2 class="t-label c-muted section-label">{t.profile.training}</h2>
      <Card class="stack-4">
        <TextField label={t.profile.name} placeholder={t.profile.namePlaceholder} value={name} onInput={setName} onBlur={() => setPrefs({ name: name.trim() })} />
        <Stepper label={t.profile.weeklyTarget} value={prefs.weeklyTarget} step={1} min={1} max={7} onChange={(v) => setPrefs({ weeklyTarget: v })} />
        <Toggle label={t.profile.vibrate} checked={prefs.vibrate} onChange={(v) => setPrefs({ vibrate: v })} />
      </Card>

      <h2 class="t-label c-muted section-label">{t.profile.appearance}</h2>
      <Card>
        <SegmentedControl<Theme>
          ariaLabel={t.profile.theme}
          options={config.themes.map((th) => ({ value: th, label: t.profile.themes[th] }))}
          value={prefs.theme}
          onChange={(v) => setPrefs({ theme: v })}
        />
      </Card>

      <h2 class="t-label c-muted section-label">{t.profile.manage}</h2>
      <Card variant="flush">
        <ListRow label={t.templates.title} href={href(routes.templates)} />
        <ListRow label={t.exercises.title} href={href(routes.exercises)} />
      </Card>

      <h2 class="t-label c-muted section-label">{t.profile.data}</h2>
      <Card variant="flush">
        <ListRow
          label={t.settings.backup}
          detail={lastBackup ? t.settings.lastBackup(formatShortDate(new Date(lastBackup))) : t.settings.neverBackedUp}
          onClick={backup}
        />
        <ListRow label={t.settings.restore} href={href(routes.restore)} />
        <ListRow label={t.settings.import} href={href(routes.import)} />
        <Toggle label={t.profile.demo} detail={t.profile.demoDetail} checked={prefs.demo} onChange={(v) => void setDemoMode(v)} />
        <ListRow label={t.settings.wipe} danger chevron={false} onClick={wipe} />
      </Card>
      {message ? <p class="t-body mt-6" role="status">{message}</p> : null}
    </Screen>
  );
}
