import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

type Props = { href: string; ariaLabel: string; children: ComponentChildren };

/** Eén inzichtregel met pijl, lijn erboven. */
export function InsightRow({ href, ariaLabel, children }: Props) {
  return (
    <a class="insight-row" href={href} aria-label={ariaLabel}>
      <span class="insight-row__text t-body">{children}</span>
      <Icon name="arrow-right" />
    </a>
  );
}
