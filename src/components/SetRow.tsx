import { config } from '../config';
import { t } from '../i18n/nl';
import { formatDuration, formatKg, formatSetIndex } from '../lib/format';

type Props = {
  index: number;
  kg: number;
  reps: number;
  /** Rust na deze set in seconden; leeg = nog niet bekend. */
  restSec?: number | null;
  /** De lopende set: toont "nu" in plaats van een rusttijd. */
  current?: boolean;
  /** Tik op de rusttijd om hem aan te passen. */
  onRestClick?: () => void;
};

export function SetRow({ index, kg, reps, restSec, current, onRestClick }: Props) {
  let rest = '';
  let restCls = 'c-muted';
  if (current) {
    rest = t.train.now;
    restCls = 'c-text';
  } else if (restSec != null) {
    rest = formatDuration(restSec);
    if (restSec < config.shortRestSec) restCls = 'c-accent';
  }
  return (
    <div class="set-row">
      <span class="set-row__index t-label c-muted">{formatSetIndex(index)}</span>
      <span class="set-row__kg t-value">{formatKg(kg)} {t.units.kg}</span>
      <span class="set-row__reps t-value">{reps}</span>
      {onRestClick && rest ? (
        <button type="button" class={`set-row__rest t-body ${restCls}`} onClick={onRestClick}>{rest}</button>
      ) : (
        <span class={`set-row__rest t-body ${restCls}`}>{rest}</span>
      )}
    </div>
  );
}
