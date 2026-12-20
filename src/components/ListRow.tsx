import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

type Props = {
  label: ComponentChildren;
  /** Kleine regel onder het label. */
  detail?: ComponentChildren;
  /** Waarde rechts (muted). */
  value?: ComponentChildren;
  href?: string;
  onClick?: () => void;
  muted?: boolean;
  chevron?: boolean;
  /** Rood: verwijderen of wissen. */
  danger?: boolean;
};

/** Rij in een lijst: label (+ detail) links, waarde en pijltje rechts, lijn erboven. */
export function ListRow({ label, detail, value, href, onClick, muted, chevron = true, danger }: Props) {
  const body = (
    <>
      <span class="list-row__main">
        <span class={`list-row__label t-value ${muted ? 'c-muted' : ''}`}>{label}</span>
        {detail ? <span class="list-row__detail t-body-sm c-muted">{detail}</span> : null}
      </span>
      {value != null ? <span class="list-row__value t-body c-muted">{value}</span> : null}
      {chevron && (href || onClick) ? <Icon name="chevron-right" class="list-row__chevron" /> : null}
    </>
  );
  const cls = `list-row ${danger ? 'is-danger' : ''}`;
  if (href) return <a class={cls} href={href}>{body}</a>;
  if (onClick) return <button type="button" class={cls} onClick={onClick}>{body}</button>;
  return <div class={cls}>{body}</div>;
}
