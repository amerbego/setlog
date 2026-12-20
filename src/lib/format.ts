import { nl } from '../i18n/nl';

const dec1 = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
const dec1Fixed = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const int = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0, useGrouping: 'always' } as unknown as Intl.NumberFormatOptions);

/** 82.5 → "82,5", 80 → "80" */
export function formatKg(kg: number): string {
  return dec1.format(kg);
}

/** 6.6 → "6,6", 7 → "7,0" */
export function formatDecimal(n: number): string {
  return dec1Fixed.format(n);
}

/** 18240 → "18.240" */
export function formatInt(n: number): string {
  return int.format(Math.round(n));
}

/** 108 → "1:48", 3725 → "1:02:05" */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** 1 → "01" */
export function formatSetIndex(n: number): string {
  return String(n).padStart(2, '0');
}

/** +7.5 → "+7,5", −2 → "−2" (echt minteken) */
export function formatSigned(n: number, suffix = ''): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${dec1.format(Math.abs(n))}${suffix}`;
}

/** 18240 kg → "18,2" (ton) */
export function formatTons(kg: number): string {
  return dec1Fixed.format(kg / 1000);
}

/** Datum → "zo 20 dec" (hoofdletters via CSS) */
export function formatShortDate(d: Date): string {
  const weekday = nl.days.shortName[(d.getDay() + 6) % 7];
  return `${weekday} ${d.getDate()} ${nl.months.short[d.getMonth()]}`;
}

/** Maandag = 0 … zondag = 6 */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}
