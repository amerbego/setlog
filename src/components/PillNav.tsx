import { href } from '../router/router';
import { Icon, type IconName } from './Icon';

export type NavItem = { path: string; label: string; icon: IconName };

type Props = { items: NavItem[]; active: string; ariaLabel: string };

/** Zwevende glazen pil onderaan met vier iconen; actief = wit vlak + accent. */
export function PillNav({ items, active, ariaLabel }: Props) {
  return (
    <nav class="pill-nav glass" aria-label={ariaLabel}>
      {items.map((item) => {
        const isActive = item.path === active;
        return (
          <a
            key={item.path}
            class={`pill-nav__tab ${isActive ? 'is-active' : ''}`}
            href={href(item.path)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.label}
          >
            <Icon name={item.icon} class="pill-nav__icon" />
            <span class="pill-nav__label">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
