import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  value: ComponentChildren;
  caption: ComponentChildren;
  href?: string;
  /** Accent op het getal (beste waarde, vooruitgang). */
  accent?: boolean;
  /** Een zin in plaats van een getal: kleinere letter. */
  sentence?: boolean;
};

/** Inzicht in één kaartregel: icoon · waarde + uitleg · pijltje. */
export function InsightCard({ icon, value, caption, href, accent, sentence }: Props) {
  const body = (
    <>
      <span class="insight__icon"><Icon name={icon} /></span>
      <span class="insight__main">
        <span class={`${sentence ? 't-value' : 't-value-lg'} ${accent ? 'c-accent' : ''}`}>{value}</span>
        <span class="t-body-sm c-muted">{caption}</span>
      </span>
      {href ? <Icon name="chevron-right" class="insight__chevron" /> : null}
    </>
  );
  return href ? <a class="insight card" href={href}>{body}</a> : <div class="insight card">{body}</div>;
}
