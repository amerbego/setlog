import { ListRow } from '../components/ListRow';
import { Screen } from '../components/Screen';
import { TopBar } from '../components/TopBar';
import { t } from '../i18n/nl';
import { href, routes } from '../router/router';

export function Settings() {
  return (
    <Screen>
      <TopBar title="" backHref={routes.train} />
      <h1 class="t-h1 mt-6">{t.settings.title}</h1>
      <div class="mt-8">
        <ListRow label={t.exercises.title} href={href(routes.exercises)} />
        <ListRow label={t.templates.title} href={href(routes.templates)} />
      </div>
    </Screen>
  );
}
