export type IconName =
  | 'back' | 'chevron-down' | 'chevron-right' | 'arrow-right' | 'arrow-up-right'
  | 'dumbbell' | 'chart' | 'calendar' | 'user' | 'plus' | 'more' | 'check' | 'close' | 'trend-up' | 'pause';

const paths: Record<IconName, string> = {
  back: 'M15 5l-7 7 7 7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 6l6 6-6 6',
  'arrow-right': 'M4 12h15M13 6l6 6-6 6',
  'arrow-up-right': 'M7 17L17 7M9 7h8v8',
  dumbbell: 'M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11',
  chart: 'M6 19v-5M12 19V6M18 19v-9',
  calendar: 'M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 3.5v5M15.5 3.5v5',
  user: 'M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5zM4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5',
  plus: 'M12 5v14M5 12h14',
  more: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  check: 'M5.5 12.5l4 4 9-9',
  close: 'M6 6l12 12M18 6L6 18',
  'trend-up': 'M4 16.5l5.5-5.5 4 4 6.5-7M14.5 8h5.5v5.5',
  pause: 'M9 6v12M15 6v12',
};

type Props = { name: IconName; class?: string };

/** Lijn-icoon; kleur volgt de tekstkleur. Geef de knop eromheen een aria-label. */
export function Icon({ name, class: cls }: Props) {
  return (
    <svg class={`icon icon--${name} ${cls ?? ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
