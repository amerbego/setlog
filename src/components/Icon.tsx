export type IconName = 'back' | 'chevron-down' | 'chevron-right' | 'arrow-right';

const paths: Record<IconName, string> = {
  back: 'M15 5l-7 7 7 7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-right': 'M9 6l6 6-6 6',
  'arrow-right': 'M4 12h15M13 6l6 6-6 6',
};

type Props = { name: IconName; class?: string };

/** Lijn-icoon; kleur volgt de tekstkleur. Geef de knop eromheen een aria-label. */
export function Icon({ name, class: cls }: Props) {
  return (
    <svg class={`icon ${cls ?? ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
