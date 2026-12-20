import { useState } from 'preact/hooks';
import { BarChart } from '../components/BarChart';
import { Card } from '../components/Card';
import { FilterTabs, type FilterTab } from '../components/FilterTabs';
import { HBars } from '../components/HBars';
import { Heatmap } from '../components/Heatmap';
import { Icon } from '../components/Icon';
import { InsightCard } from '../components/InsightCard';
import { LineChart } from '../components/LineChart';
import { Screen } from '../components/Screen';
import { SegmentedControl } from '../components/SegmentedControl';
import { ValueRow } from '../components/ValueRow';
import { config } from '../config';
import { listExercises, listSessions, listSets } from '../db/repo';
import { useLoad } from '../hooks/useLoad';
import { usePrefs } from '../hooks/usePrefs';
import { t } from '../i18n/nl';
import { formatDecimal, formatInt, formatKg, formatShortDate, formatSigned, formatTons } from '../lib/format';
import {
  completedSessions, consistency, exercisesWithData, isoWeek, muscleFrequency, sessionsPerWeek, strength,
  strengthTrend, trainingCalendar, volumeByMuscle, volumeComparison, weeklyVolume, type Range,
} from '../logic/progress';
import { weekStart } from '../logic/train';
import { href, routes } from '../router/router';

export type Segment = 'strength' | 'volume' | 'frequency';

export const progressRanges: FilterTab[] = [
  { id: 'm1', label: t.progress.ranges.m1 },
  { id: 'm3', label: t.progress.ranges.m3 },
  { id: 'm6', label: t.progress.ranges.m6 },
  { id: 'y1', label: t.progress.ranges.y1 },
];

type Bar = { value: number; label: string; current?: boolean };
type HRow = { label: string; value: number; display: string; best?: boolean };

export type ProgressData = {
  segment: Segment;
  onSegment: (s: Segment) => void;
  empty?: boolean;
  strength?: {
    exercises: { id: string; name: string }[];
    exerciseId: string;
    onExercise: (id: string) => void;
    range: string;
    onRange: (r: string) => void;
    current: number | null;
    change: number | null;
    values: number[];
    xLabels: string[];
    record: { e1rm: number; date: string } | null;
    heaviest: { kg: number; reps: number } | null;
    mostReps: { kg: number; reps: number } | null;
  };
  volume?: { weeks: Bar[]; last4: number; changePct: number | null; byMuscle: HRow[] };
  frequency?: { weeks: Bar[]; average: number; consistency: { hit: number; of: number }; calendar: (0 | 1 | null)[][]; muscles: HRow[] };
  insights?: { strength: { pct: number; weeks: number; n: number; best: string } | null; week: { done: number; target: number } };
};

export function ProgressView(p: ProgressData) {
  const s = p.strength;
  return (
    <Screen nav={routes.progress} class="progress">
      <h1 class="t-h1 screen__title">{t.progress.title}</h1>
      <div class="mt-4">
        <SegmentedControl<Segment>
          ariaLabel={t.progress.segmentsLabel}
          value={p.segment}
          onChange={p.onSegment}
          options={(['strength', 'volume', 'frequency'] as const).map((v) => ({ value: v, label: t.progress.segments[v] }))}
        />
      </div>

      {p.empty ? (
        <Card class="mt-6"><p class="t-body c-muted">{t.progress.emptyTrend}</p></Card>
      ) : null}

      {p.segment === 'strength' && s ? (
        <Card class="mt-6 progress__strength">
          <div class="card-head">
            <label class="progress__exercise">
              <span class="t-h3">{s.exercises.find((e) => e.id === s.exerciseId)?.name ?? t.progress.chooseExercise}</span>
              <Icon name="chevron-down" class="progress__chevron" />
              <select class="progress__select" value={s.exerciseId} aria-label={t.progress.chooseExercise}
                onChange={(e) => s.onExercise((e.target as HTMLSelectElement).value)}>
                {s.exercises.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </label>
          </div>
          <p class="t-body-sm c-muted">{t.progress.e1rmEst}</p>
          <div class="progress__e1rm">
            <span class="t-display-sm">{s.current != null ? formatKg(Math.round(s.current * 2) / 2) : '–'}</span>
            <span class="t-unit">{t.units.kg}</span>
            {s.change != null && s.change !== 0 ? (
              <span class={`t-value progress__delta ${s.change > 0 ? 'c-accent' : 'c-muted'}`}>{formatSigned(Math.round(s.change * 2) / 2, ` ${t.units.kg}`)}</span>
            ) : null}
          </div>
          <div class="progress__chart">
            {s.values.length > 1
              ? <LineChart values={s.values} xLabels={s.xLabels} formatY={(v) => formatInt(v)} ariaLabel={t.progress.chartLabel} />
              : <p class="t-body-sm c-muted">{t.progress.emptyTrend}</p>}
          </div>
          <div class="progress__ranges">
            <FilterTabs items={progressRanges} active={s.range} onChange={s.onRange} ariaLabel={t.progress.rangesLabel} />
          </div>
          <div class="mt-2">
            <ValueRow label={t.progress.record} value={s.record ? `${formatKg(Math.round(s.record.e1rm * 2) / 2)} ${t.units.kg}` : '–'} />
            {s.record ? <p class="t-body-sm c-muted progress__record-date">{formatShortDate(new Date(s.record.date))}</p> : null}
            <ValueRow label={t.progress.heaviest} value={s.heaviest ? t.progress.times(formatKg(s.heaviest.kg), s.heaviest.reps) : '–'} />
            <ValueRow label={t.progress.mostReps} value={s.mostReps ? t.progress.times(formatKg(s.mostReps.kg), s.mostReps.reps) : '–'} />
          </div>
        </Card>
      ) : null}

      {p.segment === 'volume' && p.volume ? (
        <>
          <Card class="mt-6">
            <div class="card-head"><h2 class="t-h3">{t.progress.last4}</h2></div>
            <div class="progress__e1rm">
              <span class="t-display-sm">{formatInt(p.volume.last4)}</span>
              <span class="t-unit">{t.units.kg}</span>
            </div>
            {p.volume.changePct != null ? (
              <p class={`t-body-sm ${p.volume.changePct > 0 ? 'c-accent' : 'c-muted'}`}>{t.progress.vsPrevious(formatSigned(Math.round(p.volume.changePct), ' %'))}</p>
            ) : null}
            <div class="mt-6">
              <p class="t-body-sm c-muted mb-3">{t.progress.volumeWeeks(p.volume.weeks.length)}</p>
              <BarChart bars={p.volume.weeks} ariaLabel={t.progress.volumeLabel} format={(v) => `${formatInt(v)} ${t.units.kg}`} />
            </div>
          </Card>
          {p.volume.byMuscle.length ? (
            <Card>
              <h2 class="t-h3 section-title">{t.progress.byMuscle}</h2>
              <HBars rows={p.volume.byMuscle} ariaLabel={t.progress.byMuscle} />
            </Card>
          ) : null}
        </>
      ) : null}

      {p.segment === 'frequency' && p.frequency ? (
        <>
          <Card class="mt-6">
            <div class="card-head"><h2 class="t-h3">{t.progress.average}</h2></div>
            <div class="progress__e1rm">
              <span class="t-display-sm">{formatDecimal(p.frequency.average)}</span>
            </div>
            <p class="t-body-sm c-muted">{t.progress.consistency} · {t.progress.consistencyValue(p.frequency.consistency.hit, p.frequency.consistency.of)}</p>
            <div class="mt-6">
              <p class="t-body-sm c-muted mb-3">{t.progress.perWeek(p.frequency.weeks.length)}</p>
              <BarChart bars={p.frequency.weeks} ariaLabel={t.progress.perWeek(p.frequency.weeks.length)} />
            </div>
          </Card>
          <Card>
            <h2 class="t-h3 section-title">{t.progress.calendar}</h2>
            <Heatmap weeks={p.frequency.calendar} dayLetters={[...t.days.short]} ariaLabel={t.progress.calendar} />
          </Card>
          {p.frequency.muscles.length ? (
            <Card>
              <h2 class="t-h3 section-title">{t.progress.muscleFreq}</h2>
              <HBars rows={p.frequency.muscles} ariaLabel={t.progress.muscleFreq} />
            </Card>
          ) : null}
        </>
      ) : null}

      {p.insights ? (
        <section class="progress__insights">
          <h2 class="t-h2 section-title">{t.progress.insights}</h2>
          {p.insights.strength ? (
            <InsightCard
              icon="trend-up"
              accent={p.insights.strength.pct > 0}
              value={formatSigned(Math.round(p.insights.strength.pct * 10) / 10, ' %')}
              caption={`${t.progress.strengthInsight(p.insights.strength.weeks, p.insights.strength.n)} · ${t.progress.mostImproved(p.insights.strength.best)}`}
            />
          ) : null}
          <InsightCard
            icon="chart"
            value={`${p.insights.week.done} / ${p.insights.week.target}`}
            caption={t.progress.thisWeekSessions}
          />
          <InsightCard icon="arrow-up-right" value={t.progress.toAnalyse} caption={t.progress.toAnalyseCaption} href={href(routes.analyse)} />
        </section>
      ) : null}
    </Screen>
  );
}

/* ── Data ─────────────────────────────────────────────────── */

async function load() {
  const [sessions, sets, exercises] = await Promise.all([listSessions(), listSets(), listExercises()]);
  return { sessions: completedSessions(sessions, sets), sets, exercises };
}

const muscleRows = (rows: { label: string; value: number }[], fmt: (v: number) => string): HRow[] =>
  rows.slice(0, 6).map((r, i) => ({ ...r, display: fmt(r.value), best: i === 0 }));

export function Progress() {
  const [data] = useLoad(load);
  const prefs = usePrefs();
  const [segment, setSegment] = useState<Segment>('strength');
  const [range, setRange] = useState<string>('m3');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  if (!data) return <ProgressView segment={segment} onSegment={setSegment} />;

  const now = new Date();
  const { sessions, exercises } = data;
  const ids = new Set(sessions.map((s) => s.id));
  const sets = data.sets.filter((s) => ids.has(s.sessionId));
  const withData = exercisesWithData(exercises, sets);
  if (!sets.length) return <ProgressView segment={segment} onSegment={setSegment} empty />;

  const exId = exerciseId && withData.some((e) => e.id === exerciseId) ? exerciseId : withData[0]?.id;
  const st = exId ? strength(sessions, sets, exId, range as Range, now) : null;
  const xLabels = st && st.points.length > 1
    ? [st.points[0], st.points[Math.floor(st.points.length / 2)], st.points[st.points.length - 1]].map((p) => {
      const d = new Date(p.date);
      return `${d.getDate()} ${t.months.short[d.getMonth()]}`;
    })
    : [];

  const weeks = config.chartWeeks;
  const vol = weeklyVolume(sessions, sets, weeks, now);
  const cmp = volumeComparison(sessions, sets, 28, now);
  const from4 = new Date(now.getTime() - 28 * 86_400_000);
  const freq = sessionsPerWeek(sessions, weeks, now);
  const trend = strengthTrend(sessions, sets, exercises, config.strengthInsightWeeks, now);
  const thisWeek = sessions.filter((s) => Date.parse(s.startedAt) >= weekStart(now).getTime()).length;
  const label = (b: { start: Date }) => t.progress.week(isoWeek(b.start));

  return (
    <ProgressView
      segment={segment}
      onSegment={setSegment}
      strength={st && exId ? {
        exercises: withData.map((e) => ({ id: e.id, name: e.name })),
        exerciseId: exId,
        onExercise: setExerciseId,
        range,
        onRange: setRange,
        current: st.current,
        change: st.change,
        values: st.points.map((p) => p.e1rm),
        xLabels,
        record: st.record ? { e1rm: st.record.e1rm, date: st.record.date } : null,
        heaviest: st.heaviest,
        mostReps: st.mostReps,
      } : undefined}
      volume={{
        weeks: vol.map((b) => ({ value: b.value, label: label(b), current: b.current })),
        last4: cmp.current,
        changePct: cmp.changePct,
        byMuscle: muscleRows(volumeByMuscle(sessions, sets, exercises, from4, t.progress.other), (v) => `${formatTons(v)} t`),
      }}
      frequency={{
        weeks: freq.map((b) => ({ value: b.value, label: label(b), current: b.current })),
        average: freq.filter((b) => !b.current).reduce((s, b) => s + b.value, 0) / Math.max(1, weeks - 1),
        consistency: consistency(freq, prefs.weeklyTarget),
        calendar: trainingCalendar(sessions, weeks, now),
        muscles: muscleRows(muscleFrequency(sessions, sets, exercises, from4, t.progress.other), String),
      }}
      insights={{
        strength: trend ? { pct: trend.avgPct, weeks: config.strengthInsightWeeks, n: trend.exercises, best: trend.best.exercise.name } : null,
        week: { done: thisWeek, target: prefs.weeklyTarget },
      }}
    />
  );
}
