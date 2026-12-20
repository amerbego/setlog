import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SetRow } from '../components/SetRow';
import { Stepper } from '../components/Stepper';
import { TextButton } from '../components/TextButton';
import { TimerRing } from '../components/TimerRing';
import { TopBar } from '../components/TopBar';
import { config } from '../config';
import { t } from '../i18n/nl';
import { formatDuration, formatKg } from '../lib/format';
import { href, routes } from '../router/router';

export type TrainData = {
  workoutName: string;
  elapsedSec: number;
  exerciseName: string;
  previous?: { kg: number; reps: number[] };
  rest?: { remainingSec: number; targetSec: number };
  /** Opgeslagen sets; de laatste met lopende timer krijgt "nu". */
  sets: { kg: number; reps: number; restSec?: number | null }[];
  kg: number;
  reps: number;
  onKg: (kg: number) => void;
  onReps: (reps: number) => void;
  onSave?: () => void;
  onDone?: () => void;
  onRestAdjust?: (deltaSec: number) => void;
  onRestStop?: () => void;
};

export function TrainView(p: TrainData) {
  const rest = p.rest;
  return (
    <Screen>
      <TopBar
        title={t.train.workoutLine(p.workoutName, formatDuration(p.elapsedSec))}
        backHref={href(routes.home)}
        actionLabel={t.train.done}
        onAction={p.onDone}
      />
      <h1 class="t-h1 train__title">{p.exerciseName}</h1>
      {p.previous ? (
        <p class="t-body c-muted train__previous">{t.train.previousLine(formatKg(p.previous.kg), p.previous.reps)}</p>
      ) : null}

      <div class="train__timer">
        <TimerRing progress={rest ? rest.remainingSec / rest.targetSec : 0}>
          <span class="t-display-sm">{formatDuration(rest?.remainingSec ?? 0)}</span>
          <span class="t-label t-label-strong c-muted">
            {t.train.restLine(formatDuration(rest?.targetSec ?? config.defaultRestSec))}
          </span>
        </TimerRing>
        <div class="train__timer-actions">
          <TextButton label={t.train.minus} onClick={() => p.onRestAdjust?.(-config.timerAdjustSec)} />
          <TextButton label={t.train.plus} onClick={() => p.onRestAdjust?.(config.timerAdjustSec)} />
          <TextButton label={t.train.stop} onClick={p.onRestStop} />
        </div>
      </div>

      <div class="train__sets">
        {p.sets.map((s, i) => (
          <SetRow
            key={i}
            index={i + 1}
            kg={s.kg}
            reps={s.reps}
            restSec={s.restSec}
            current={i === p.sets.length - 1 && rest != null}
          />
        ))}
      </div>

      <div class="train__steppers">
        <Stepper label={t.train.kilo} value={p.kg} step={config.kgStep} onChange={p.onKg} format={formatKg} />
        <Stepper label={t.train.reps} value={p.reps} step={config.repsStep} onChange={p.onReps} />
      </div>

      <div class="spacer" />
      <div class="train__action">
        <PrimaryButton label={t.train.saveSet(p.sets.length + 1)} onClick={p.onSave} />
      </div>
    </Screen>
  );
}

/** Fase 1: loggen komt in fase 2. */
export function Train() {
  return (
    <Screen nav={routes.train}>
      <h1 class="t-h1 screen__title">{t.train.title}</h1>
      <p class="t-body c-muted mt-6">{t.train.empty}</p>
    </Screen>
  );
}
