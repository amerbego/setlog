import { FilterTabs } from '../components/FilterTabs';
import { Icon } from '../components/Icon';
import { LineChart } from '../components/LineChart';
import { MiniBars } from '../components/MiniBars';
import { Screen } from '../components/Screen';
import { ValueRow } from '../components/ValueRow';
import { t } from '../i18n/nl';
import { formatKg, formatSigned, formatTons } from '../lib/format';
import { routes } from '../router/router';

export const progressRanges = [
  { id: '1m', label: t.progress.ranges.m1 },
  { id: '3m', label: t.progress.ranges.m3 },
  { id: '6m', label: t.progress.ranges.m6 },
  { id: '1y', label: t.progress.ranges.y1 },
];

export type ProgressData = {
  exerciseName: string;
  range: string;
  onRange: (id: string) => void;
  onPickExercise?: () => void;
  e1rm: number;
  e1rmDelta: number;
  series: number[];
  heaviest: { kg: number; reps: number };
  mostReps: { kg: number; reps: number };
  weeklyVolumeKg: number[];
};

export function ProgressView(p: ProgressData) {
  const thisWeek = p.weeklyVolumeKg[p.weeklyVolumeKg.length - 1] ?? 0;
  return (
    <Screen nav={routes.progress}>
      <h1 class="t-h1 screen__title">{t.progress.title}</h1>
      <div class="row progress__controls">
        <button type="button" class="progress__exercise t-label t-label-strong" onClick={p.onPickExercise}>
          {p.exerciseName}
          <Icon name="chevron-down" class="progress__chevron" />
          <span class="sr-only">{t.progress.chooseExercise}</span>
        </button>
        <FilterTabs items={progressRanges} active={p.range} onChange={p.onRange} ariaLabel={t.progress.rangesLabel} />
      </div>

      <p class="t-label t-label-strong c-muted progress__e1rm-label">{t.progress.e1rm}</p>
      <div class="row progress__e1rm">
        <p class="t-display">{formatKg(p.e1rm)}<span class="t-unit">{t.units.kg}</span></p>
        <p class="t-value c-accent">{formatSigned(p.e1rmDelta)}</p>
      </div>

      <div class="bleed progress__chart">
        <LineChart values={p.series} ariaLabel={t.progress.chartLabel} />
      </div>

      <div class="progress__rows">
        <ValueRow label={t.progress.heaviest} value={t.progress.times(formatKg(p.heaviest.kg), p.heaviest.reps)} />
        <ValueRow label={t.progress.mostReps} value={t.progress.times(formatKg(p.mostReps.kg), p.mostReps.reps)} />
        <ValueRow label={t.progress.volumeWeek} value={`${formatTons(thisWeek)} ${t.units.ton}`}>
          <MiniBars values={p.weeklyVolumeKg} ariaLabel={t.progress.volumeLabel} />
        </ValueRow>
      </div>
    </Screen>
  );
}

/** Fase 1: nog geen data. */
export function Progress() {
  return (
    <Screen nav={routes.progress}>
      <h1 class="t-h1 screen__title">{t.progress.title}</h1>
      <p class="t-body c-muted mt-6">{t.progress.empty}</p>
    </Screen>
  );
}
