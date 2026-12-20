import { Dev } from './dev/Dev';
import { matchPath, routes, usePath } from './router/router';
import { Analyse } from './screens/Analyse';
import { Exercises } from './screens/Exercises';
import { History, SessionDetail } from './screens/History';
import { Home } from './screens/Home';
import { Import } from './screens/Import';
import { NotFound } from './screens/NotFound';
import { Profile } from './screens/Profile';
import { Progress } from './screens/Progress';
import { Restore } from './screens/Restore';
import { TemplateEdit, Templates } from './screens/Templates';
import { Train } from './screens/Train';

const screens: Record<string, () => preact.JSX.Element> = {
  [routes.home]: Home,
  [routes.train]: Train,
  [routes.progress]: Progress,
  [routes.analyse]: Analyse,
  [routes.exercises]: Exercises,
  [routes.templates]: Templates,
  [routes.history]: History,
  [routes.profile]: Profile,
  [routes.settings]: Profile,
  [routes.import]: Import,
  [routes.restore]: Restore,
};

export function App() {
  const path = usePath();
  // De testpagina is breder dan de app-kolom.
  if (path === routes.dev) return <Dev />;
  const tpl = matchPath(routes.template, path);
  if (tpl) return <div class="app"><TemplateEdit key={tpl.id} id={tpl.id} /></div>;
  const session = matchPath(routes.session, path);
  if (session) return <div class="app"><SessionDetail key={session.id} id={session.id} /></div>;
  const ScreenComponent = screens[path] ?? NotFound;
  return (
    <div class="app">
      <ScreenComponent />
    </div>
  );
}
