import { Screen } from '../components/Screen';
import { TopBar } from '../components/TopBar';
import { href, routes } from '../router/router';

/** Lege schermen voor fase 1 (Oefeningen, Trainingen, Geschiedenis, Instellingen). */
export function Placeholder({ title }: { title: string }) {
  return (
    <Screen>
      <TopBar title="" backHref={href(routes.home)} />
      <h1 class="t-h1 mt-6">{title}</h1>
    </Screen>
  );
}
