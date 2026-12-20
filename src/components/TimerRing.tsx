import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';

type Props = {
  /** Resterend deel van de rust, 0–1. */
  progress: number;
  children?: ComponentChildren;
};

const SIZE = 216;
const C = SIZE / 2;
const R = 104;
const LEN = 2 * Math.PI * R;

/** Ring om de rusttimer: dunne achtergrond, verloop-voortgang en gloed. */
export function TimerRing({ progress, children }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const grad = `ring-grad-${uid}`;
  const blur = `ring-blur-${uid}`;
  const p = Math.min(1, Math.max(0, progress));
  const dash = `${LEN * p} ${LEN}`;
  return (
    <div class="timer-ring">
      <svg class="timer-ring__svg" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <defs>
          <linearGradient id={grad} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" class="stop-white" />
            <stop offset=".55" class="stop-gray-400" />
            <stop offset="1" class="stop-gray-800" />
          </linearGradient>
          <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <circle class="timer-ring__track" cx={C} cy={C} r={R} />
        <g transform={`rotate(-90 ${C} ${C})`}>
          <circle class="timer-ring__glow" cx={C} cy={C} r={R} stroke={`url(#${grad})`} stroke-dasharray={dash} filter={`url(#${blur})`} />
          <circle class="timer-ring__progress" cx={C} cy={C} r={R} stroke={`url(#${grad})`} stroke-dasharray={dash} />
        </g>
      </svg>
      <div class="timer-ring__center">{children}</div>
    </div>
  );
}
