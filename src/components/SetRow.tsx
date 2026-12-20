import { config } from '../config';
import { t } from '../i18n/nl';
import { formatDuration, formatKg } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  index: number;
  kg: number;
  reps: number;
  /** Rust na deze set in seconden; leeg = nog niet bekend. */
  restSec?: number | null;
  /** done = opgeslagen, current = deze set is aan de beurt, planned = doel uit het schema. */
  state?: 'done' | 'current' | 'planned';
  /** De rust van deze set loopt nu. */
  resting?: boolean;
  /** Tik op de rij om set en rusttijd aan te passen. */
  onClick?: () => void;
  ariaLabel?: string;
};

/** Set: nummer · kilo · reps · rust · status. Rust < doel in accent. */
export function SetRow({ index, kg, reps, restSec, state = 'done', resting, onClick, ariaLabel }: Props) {
  let rest = '';
  let restCls = 'c-muted';
  if (resting) {
    rest = t.train.now;
    restCls = 'c-text';
  } else if (state === 'done' && restSec != null) {
    rest = formatDuration(restSec);
    if (restSec < config.shortRestSec) restCls = 'c-accent';
  }
  const cells = (
    <>
      <span class="set-row__index t-body-sm c-muted">{index}</span>
      <span class="set-row__kg t-value">{formatKg(kg)} {t.units.kg}</span>
      <span class="set-row__reps t-value">{t.train.repsCount(reps)}</span>
      <span class={`set-row__rest t-body-sm ${restCls}`}>{rest}</span>
      <span class={`set-row__check is-${state}`} aria-hidden="true">{state === 'done' ? <Icon name="check" /> : null}</span>
    </>
  );
  const cls = `set-row is-${state}`;
  if (onClick) {
    return <button type="button" class={cls} onClick={onClick} aria-label={ariaLabel}>{cells}</button>;
  }
  return <div class={cls} aria-label={ariaLabel}>{cells}</div>;
}
