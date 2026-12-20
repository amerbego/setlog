import { useId } from 'preact/hooks';

type Props = {
  size: number;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

/** Korrelige grijze bol, half buiten beeld. Eén per scherm. */
export function Orb({ size, top, right, bottom, left }: Props) {
  const id = `grain-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const px = (n?: number) => (n == null ? undefined : `${n}px`);
  return (
    <div
      class="orb"
      aria-hidden="true"
      style={{ width: px(size), height: px(size), top: px(top), right: px(right), bottom: px(bottom), left: px(left) }}
    >
      <svg class="grain">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
    </div>
  );
}
