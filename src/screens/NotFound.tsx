import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { t } from '../i18n/nl';
import { href, routes } from '../router/router';

export function NotFound() {
  return (
    <Screen>
      <p class="t-body">{t.screens.notFound}</p>
      <div class="spacer" />
      <PrimaryButton label={t.screens.toHome} href={href(routes.home)} />
    </Screen>
  );
}
