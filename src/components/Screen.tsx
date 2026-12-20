import type { ComponentChildren } from 'preact';
import { t } from '../i18n/nl';
import { routes } from '../router/router';
import { PillNav, type NavItem } from './PillNav';

const navItems: NavItem[] = [
  { path: routes.home, label: t.nav.home },
  { path: routes.train, label: t.nav.train },
  { path: routes.progress, label: t.nav.progress },
  { path: routes.analyse, label: t.nav.analyse },
];

type Props = {
  /** Actieve tab in de menubalk; leeg = geen menubalk. */
  nav?: string;
  children: ComponentChildren;
};

/** Schermkader: marges, safe areas en (optioneel) de menubalk. */
export function Screen({ nav, children }: Props) {
  return (
    <main class={`screen ${nav ? 'screen--nav' : ''}`}>
      {children}
      {nav ? <PillNav items={navItems} active={nav} ariaLabel={t.nav.label} /> : null}
    </main>
  );
}
