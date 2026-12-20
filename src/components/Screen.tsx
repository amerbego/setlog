import type { ComponentChildren } from 'preact';
import { t } from '../i18n/nl';
import { routes } from '../router/router';
import { PillNav, type NavItem } from './PillNav';

const navItems: NavItem[] = [
  { path: routes.home, label: t.nav.train, icon: 'dumbbell' },
  { path: routes.progress, label: t.nav.progress, icon: 'chart' },
  { path: routes.history, label: t.nav.history, icon: 'calendar' },
  { path: routes.profile, label: t.nav.profile, icon: 'user' },
];

type Props = {
  /** Actieve tab in de menubalk; leeg = geen menubalk. */
  nav?: string;
  /** Extra klasse voor schermspecifieke indeling. */
  class?: string;
  children: ComponentChildren;
};

/** Schermkader: marges, safe areas en (optioneel) de menubalk. */
export function Screen({ nav, class: cls, children }: Props) {
  return (
    <main class={`screen ${nav ? 'screen--nav' : ''} ${cls ?? ''}`}>
      {children}
      {nav ? <PillNav items={navItems} active={nav} ariaLabel={t.nav.label} /> : null}
    </main>
  );
}
