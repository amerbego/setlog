import { formatDecimal } from '../lib/format';

export type RestBar = { label: string; value: number | null };

type Props = { rows: RestBar[]; bestIndex?: number };

/** Label · dunne balk · waarde. Beste bucket in accent. */
export function RestBars({ rows, bestIndex }: Props) {
  const max = Math.max(...rows.map((r) => r.value ?? 0), 1);
  return (
    <ul class="rest-bars">
      {rows.map((r, i) => (
        <li key={r.label} class={`rest-bars__row ${i === bestIndex ? 'is-best' : ''}`}>
          <span class="rest-bars__label t-label t-label-strong">{r.label}</span>
          <span class="rest-bars__track">
            <span class="rest-bars__fill" style={{ '--v': (r.value ?? 0) / max }} />
          </span>
          <span class="rest-bars__value t-value">{r.value == null ? '–' : formatDecimal(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}
