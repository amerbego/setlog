type Bar = { value: number; label: string; current?: boolean };

type Props = { bars: Bar[]; ariaLabel: string; format?: (v: number) => string };

/** Staafjes per week of maand; de huidige in accent. Labels eronder. */
export function BarChart({ bars, ariaLabel, format }: Props) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <figure class="bar-chart" role="img" aria-label={ariaLabel}>
      <div class="bar-chart__bars">
        {bars.map((b, i) => (
          <div key={i} class={`bar-chart__col ${b.current ? 'is-current' : ''}`}>
            <div class="bar-chart__bar" style={{ '--v': b.value / max }} title={format ? format(b.value) : String(b.value)} />
          </div>
        ))}
      </div>
      <div class="bar-chart__labels" aria-hidden="true">
        {bars.map((b, i) => <span key={i} class="bar-chart__label">{b.label}</span>)}
      </div>
    </figure>
  );
}
