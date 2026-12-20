import { useState } from 'preact/hooks';
import { Card } from '../components/Card';
import { DayDots } from '../components/DayDots';
import { FilterTabs, type FilterTab } from '../components/FilterTabs';
import { Orb } from '../components/Orb';
import { RestBars, type RestBar } from '../components/RestBars';
import { Screen } from '../components/Screen';
import { Sparkline } from '../components/Sparkline';
import { TopBar } from '../components/TopBar';
import { config } from '../config';
import { listExercises, listSessions, listSets } from '../db/repo';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { formatDecimal, formatDuration, formatInt, formatShortDate, formatSigned } from '../lib/format';
import { dropPerSet, outliers, restAnalysis, shortRestCost, timeAnalysis, type DayPart } from '../logic/analytics';
import { completedSessions } from '../logic/progress';
import { routes } from '../router/router';

export type AnalyseData = {
  setCount: number;
  filters: FilterTab[];
  filter: string;
  onFilter: (id: string) => void;
  hero?: { value: string; label: string } | null;
  rest?: { rows: RestBar[]; best: number | null; advice: string | null } | { missing: number };
  moment?: { title: string; deltaPct: number; days: (number | null)[]; bestDay: number | null } | { missing: number };
  drop?: { values: number[] } | { missing: number };
  outliers?: { title: string; detail: string; positive: boolean }[];
};

const isMissing = (x: object | undefined): x is { missing: number } => !!x && 'missing' in x;

function TooLittle({ text }: { text: string }) {
  return <p class="t-body-sm c-muted">{t.analyse.tooLittle} {text}</p>;
}

export function AnalyseView(p: AnalyseData) {
  return (
    <Screen nav={routes.progress} class="analyse">
      <Orb size={300} top={-70} right={-130} />
      <TopBar title="" backHref={routes.progress} />
      <div class="row analyse__head">
        <h1 class="t-h1">{t.analyse.title}</h1>
        <span class="t-body-sm c-muted">{t.analyse.setsCount(formatInt(p.setCount))}</span>
      </div>
      <div class="analyse__filters">
        <FilterTabs items={p.filters} active={p.filter} onChange={p.onFilter} ariaLabel={t.analyse.exerciseFilter} />
      </div>

      {p.hero ? (
        <section class="analyse__hero">
          <p class="t-hero-xl">{p.hero.value}</p>
          <p class="t-label c-muted analyse__hero-label">{p.hero.label}</p>
        </section>
      ) : null}

      <Card class="mt-6">
        <h2 class="t-h3 section-title">{t.analyse.restToReps}</h2>
        {!p.rest || isMissing(p.rest)
          ? <TooLittle text={t.analyse.logMore(isMissing(p.rest) ? p.rest.missing : config.minPairsPerBucket * 2)} />
          : (
            <>
              <RestBars rows={p.rest.rows} bestIndex={p.rest.best ?? undefined} />
              {p.rest.advice ? <p class="t-body-sm c-muted mt-4">{p.rest.advice}</p> : null}
            </>
          )}
      </Card>

      <Card>
        <h2 class="t-h3 section-title">{t.analyse.bestMoment}</h2>
        {!p.moment || isMissing(p.moment)
          ? <TooLittle text={t.analyse.tooLittleSessions(isMissing(p.moment) ? p.moment.missing : config.minSessionsPerSlot)} />
          : (
            <>
              <div class="analyse__moment">
                <p class="t-h2 t-h2-lg">{p.moment.title}</p>
                <p class="t-value c-accent">{t.analyse.vsAverage(formatSigned(p.moment.deltaPct, ' %'))}</p>
              </div>
              <div class="analyse__days"><DayDots values={p.moment.days} bestIndex={p.moment.bestDay ?? undefined} /></div>
            </>
          )}
      </Card>

      <Card>
        <h2 class="t-h3 section-title">{t.analyse.dropPerSet}</h2>
        {!p.drop || isMissing(p.drop)
          ? <TooLittle text={t.analyse.tooLittleSessions(isMissing(p.drop) ? p.drop.missing : config.minSessionsPerSlot)} />
          : (
            <div class="row analyse__drop">
              <p class="t-value-lg">
                {p.drop.values.map((v, i) => (
                  <span key={i}>
                    {i ? <span class="c-muted analyse__sep"> · </span> : null}
                    <span class={i === (p.drop as { values: number[] }).values.length - 1 && i > 0 ? 'c-accent' : ''}>{v}</span>
                  </span>
                ))}
              </p>
              <Sparkline values={(p.drop as { values: number[] }).values} />
            </div>
          )}
      </Card>

      {p.outliers && p.outliers.length ? (
        <Card variant="flush">
          <h2 class="t-h3 section-title analyse__outliers-title">{t.analyse.outliers}</h2>
          {p.outliers.map((o, i) => (
            <div key={i} class="list-row">
              <span class="list-row__main">
                <span class={`list-row__label t-value ${o.positive ? 'c-accent' : ''}`}>{o.title}</span>
                <span class="list-row__detail t-body-sm c-muted">{o.detail}</span>
              </span>
            </div>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

/* ── Data ─────────────────────────────────────────────────── */

async function load() {
  const [sessions, sets, exercises] = await Promise.all([listSessions(), listSets(), listExercises()]);
  const done = completedSessions(sessions, sets);
  const ids = new Set(done.map((s) => s.id));
  return { sessions: done, sets: sets.filter((s) => ids.has(s.sessionId)), exercises };
}

const BUCKET_LABELS = t.analyse.restBuckets;

export function Analyse() {
  const [data] = useLoad(load);
  const [filter, setFilter] = useState('all');
  if (!data) return <AnalyseView setCount={0} filters={[]} filter={filter} onFilter={setFilter} />;
  const { sessions, sets, exercises } = data;

  // Filters: Alles + de 4 meest gelogde oefeningen.
  const count = new Map<string, number>();
  for (const s of sets) count.set(s.exerciseId, (count.get(s.exerciseId) ?? 0) + 1);
  const top = exercises.filter((e) => count.has(e.id)).sort((a, b) => count.get(b.id)! - count.get(a.id)!).slice(0, 4);
  const filters: FilterTab[] = [{ id: 'all', label: t.analyse.all }, ...top.map((e) => ({ id: e.id, label: e.name }))];
  const exerciseId = filter === 'all' ? undefined : filter;
  const input = { sessions, sets, exerciseId };
  const own = exerciseId ? sets.filter((s) => s.exerciseId === exerciseId) : sets;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const sessionById = new Map(sessions.map((s) => [s.id, s]));

  const rest = restAnalysis(input);
  const cost = shortRestCost(input, config.restBucketEdgesSec[1]);
  const time = timeAnalysis(input);
  const drop = dropPerSet(input);
  const out = outliers(input);

  let hero: AnalyseData['hero'] = null;
  if (cost && Math.round(cost.diff) <= -1) {
    hero = { value: formatSigned(Math.round(cost.diff)), label: t.analyse.heroRestLabel(formatDuration(config.restBucketEdgesSec[1])) };
  } else if (drop.enough) {
    const vals = drop.values.filter((v): v is number => v != null);
    hero = { value: `${vals[vals.length - 1]}%`, label: t.analyse.heroDropLabel(vals.length) };
  }

  const dayName = (i: number) => t.days.long[i];
  let moment: AnalyseData['moment'];
  if (time.bestDay) {
    const avgAll = time.days.filter((d) => d.enough).reduce((s, d) => s + d.avg!, 0) / time.days.filter((d) => d.enough).length;
    const best = Number(time.bestDay.key);
    const vals = time.days.map((d) => (d.enough ? d.avg! : null));
    const nums = vals.filter((v): v is number => v != null);
    const lo = Math.min(...nums);
    const hi = Math.max(...nums);
    const combo = time.bestCombo ? time.bestCombo.key.split('|') : null;
    const title = combo && Number(combo[0]) === best
      ? `${dayName(best)}${t.analyse.dayParts[combo[1] as DayPart]}`
      : dayName(best);
    moment = {
      title,
      deltaPct: Math.round((time.bestDay.avg! / avgAll - 1) * 1000) / 10,
      days: vals.map((v) => (v == null ? null : hi > lo ? (v - lo) / (hi - lo) : 1)),
      bestDay: best,
    };
  } else {
    const have = Math.max(0, ...time.days.map((d) => d.sessions));
    moment = { missing: Math.max(1, config.minSessionsPerSlot - have) };
  }

  const restRows: RestBar[] = rest.buckets.map((b, i) => ({ label: BUCKET_LABELS[i], value: b.pairs >= config.minPairsPerBucket ? b.avgReps : null }));
  const outlierRows = [...out.worst, ...(out.best ? [out.best] : [])].map((o) => {
    const s = sessionById.get(o.set.sessionId);
    return {
      title: t.analyse.outlierLine(byId.get(o.set.exerciseId)?.name ?? '–', s ? formatShortDate(new Date(s.startedAt)) : ''),
      detail: t.analyse.outlierDetail(o.set.reps, formatDecimal(o.expected), o.restBeforeSec != null ? formatDuration(o.restBeforeSec) : null),
      positive: o.diff > 0,
    };
  });

  return (
    <AnalyseView
      setCount={own.length}
      filters={filters}
      filter={filter}
      onFilter={setFilter}
      hero={hero}
      rest={rest.enough
        ? { rows: restRows, best: rest.best, advice: rest.advice ? t.analyse.restAdvice(formatDuration(rest.buckets[rest.advice].from)) : null }
        : { missing: rest.missingPairs }}
      moment={moment}
      drop={drop.enough ? { values: drop.values.filter((v): v is number => v != null) } : { missing: Math.max(1, config.minSessionsPerSlot - drop.sessions) }}
      outliers={outlierRows}
    />
  );
}
