import { render } from 'preact';
import '@fontsource-variable/outfit';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './dev/dev.css';
import { App } from './app';
import { requestPersistentStorage } from './db/persist';
import { startSync } from './sync';

render(<App />, document.getElementById('app')!);

requestPersistentStorage();
startSync();
