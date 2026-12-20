import { href } from '../router/router';

export type NavItem = { path: string; label: string };

type Props = { items: NavItem[]; active: string; ariaLabel: string };

/** Zwevende menubalk onderaan. */
export function PillNav({ items, active, ariaLabel }: Props) {
  return (
    <nav class="pill-nav" aria-label={ariaLabel}>
      {items.map((item) => {
        const isActive = item.path === active;
        return (
          <a
            key={item.path}
            class={`pill-nav__tab ${isActive ? 'is-active' : ''}`}
            href={href(item.path)}
            aria-current={isActive ? 'page' : undefined}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
