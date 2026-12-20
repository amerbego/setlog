type Props = {
  /** Weken van oud naar nieuw, elk 7 dagen (ma–zo): 0 = niet getraind, 1 = getraind, null = toekomst. */
  weeks: (0 | 1 | null)[][];
  dayLetters: string[];
  ariaLabel: string;
};

/** Kalender-heatmap: kolom per week, rij per dag. */
export function Heatmap({ weeks, dayLetters, ariaLabel }: Props) {
  return (
    <div class="heatmap" role="img" aria-label={ariaLabel}>
      <div class="heatmap__letters" aria-hidden="true">
        {dayLetters.map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div class="heatmap__grid">
        {weeks.map((w, wi) => (
          <div key={wi} class="heatmap__week">
            {w.map((d, di) => <span key={di} class={`heatmap__cell ${d === 1 ? 'is-on' : d === null ? 'is-future' : ''}`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
