import { t } from '../i18n/nl';

type Props = {
  /** Prestatie per weekdag (ma–zo), 0–1 geschaald; null = te weinig data. */
  values: (number | null)[];
  /** Index van de beste dag (accent). */
  bestIndex?: number;
};

/** Grootte en helderheid van de stip tonen de prestatie per dag. */
export function DayDots({ values, bestIndex }: Props) {
  return (
    <ol class="day-dots">
      {values.map((v, i) => {
        const best = i === bestIndex;
        return (
          <li key={i} class={`day-dots__day ${best ? 'is-best' : ''} ${v == null ? 'is-empty' : ''}`}>
            <span class="day-dots__cell">
              <span class="day-dots__dot" style={{ '--v': v ?? 0 }} />
            </span>
            <span class="day-dots__letter t-label t-label-strong" aria-hidden="true">{t.days.short[i]}</span>
            <span class="sr-only">{t.days.long[i]}</span>
          </li>
        );
      })}
    </ol>
  );
}
