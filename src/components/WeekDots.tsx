import { t } from '../i18n/nl';

export type WeekDay = { trained: boolean; today?: boolean };

type Props = { days: WeekDay[] };

/** 7 stippen, ma t/m zo: getraind wit, niet getraind gedempt, vandaag een accent-ring. */
export function WeekDots({ days }: Props) {
  return (
    <ol class="week-dots">
      {days.map((d, i) => (
        <li key={i} class={`week-dots__day ${d.trained ? 'is-trained' : ''} ${d.today ? 'is-today' : ''}`}>
          <span class="week-dots__dot" />
          <span class="week-dots__letter t-label t-label-strong" aria-hidden="true">{t.days.short[i]}</span>
          <span class="sr-only">{t.days.long[i]}</span>
        </li>
      ))}
    </ol>
  );
}
