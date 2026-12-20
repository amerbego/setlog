type Row = { label: string; value: number; display: string; best?: boolean };

type Props = { rows: Row[]; ariaLabel: string };

/** Horizontale balken (volume per spiergroep). */
export function HBars({ rows, ariaLabel }: Props) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul class="hbars" aria-label={ariaLabel}>
      {rows.map((r) => (
        <li key={r.label} class={`hbars__row ${r.best ? 'is-best' : ''}`}>
          <span class="hbars__label t-body-sm">{r.label}</span>
          <span class="hbars__track"><span class="hbars__fill" style={{ '--v': r.value / max }} /></span>
          <span class="hbars__value t-body-sm">{r.display}</span>
        </li>
      ))}
    </ul>
  );
}
