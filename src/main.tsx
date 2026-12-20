import { render } from 'preact';
import '@fontsource-variable/outfit';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './dev/dev.css';
import { App } from './app';
import { requestPersistentStorage } from './db/persist';
import { initDemoMode } from './demo';
import { applyTheme, getPrefs } from './lib/prefs';
import { startSync } from './sync';
import { handleAuthRedirect } from './sync/supabase';

async function start() {
  applyTheme(getPrefs().theme);
  await initDemoMode().catch(() => undefined);
  // Binnengekomen via een link uit een mail (wachtwoord instellen, bevestigen)?
  await handleAuthRedirect().catch(() => undefined);
  render(<App />, document.getElementById('app')!);
  requestPersistentStorage();
  startSync();
}

void start();
