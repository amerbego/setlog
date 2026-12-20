import type { ComponentChildren } from 'preact';

type Props = {
  label: string;
  value: ComponentChildren;
  /** Optioneel iets tussen label en waarde, bijv. MiniBars. */
  children?: ComponentChildren;
};

/** Label links, waarde rechts, lijn erboven. */
export function ValueRow({ label, value, children }: Props) {
  return (
    <div class="value-row">
      <span class="value-row__label t-label c-muted">{label}</span>
      {children ? <span class="value-row__middle">{children}</span> : null}
      <span class="value-row__value t-value">{value}</span>
    </div>
  );
}
