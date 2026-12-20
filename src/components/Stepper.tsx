import { useEffect, useRef } from 'preact/hooks';
import { config } from '../config';
import { t } from '../i18n/nl';

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step: number;
  min?: number;
  max?: number;
  format?: (n: number) => string;
};

/** − waarde +. Lang indrukken = sneller. */
export function Stepper({ label, value, onChange, step, min = 0, max = Infinity, format = String }: Props) {
  // Laatste waarde bijhouden zodat herhaling vanuit een timer klopt.
  const valueRef = useRef(value);
  valueRef.current = value;
  const timer = useRef<number | undefined>(undefined);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 1000) / 1000));
  const bump = (dir: 1 | -1) => {
    const next = clamp(valueRef.current + dir * step);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChange(next);
    }
  };

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);

  const start = (dir: 1 | -1) => (e: PointerEvent) => {
    if (e.button !== 0) return;
    bump(dir);
    const { delayMs, intervalMs, fastIntervalMs, fastAfterSteps } = config.stepperRepeat;
    let count = 0;
    const repeat = () => {
      bump(dir);
      count += 1;
      timer.current = window.setTimeout(repeat, count >= fastAfterSteps ? fastIntervalMs : intervalMs);
    };
    stop();
    timer.current = window.setTimeout(repeat, delayMs);
  };
  // Toetsenbord (Enter/spatie) geeft een click zonder pointer: detail === 0.
  const keyClick = (dir: 1 | -1) => (e: MouseEvent) => {
    if (e.detail === 0) bump(dir);
  };

  const button = (dir: 1 | -1) => (
    <button
      type="button"
      class="stepper__button"
      aria-label={dir < 0 ? t.train.decrease(label) : t.train.increase(label)}
      onPointerDown={start(dir)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={keyClick(dir)}
      disabled={dir < 0 ? value <= min : value >= max}
    >
      <span aria-hidden="true">{dir < 0 ? '−' : '+'}</span>
    </button>
  );

  return (
    <div class="stepper">
      <span class="stepper__label t-label t-label-strong c-muted">{label}</span>
      <div class="stepper__controls">
        {button(-1)}
        <output class="stepper__value" aria-live="polite">{format(value)}</output>
        {button(1)}
      </div>
    </div>
  );
}
