import { DayDots } from '../components/DayDots';
import { FilterTabs, type FilterTab } from '../components/FilterTabs';
import { Orb } from '../components/Orb';
import { RestBars, type RestBar } from '../components/RestBars';
import { Screen } from '../components/Screen';
import { Sparkline } from '../components/Sparkline';
import { t } from '../i18n/nl';
import { formatDuration, formatInt, formatSigned } from '../lib/format';
import { routes } from '../router/router';

export type AnalyseData = {
  setCount: number;
  filters: FilterTab[];
  filter: string;
  onFilter: (id: string) => void;
  hero: { value: number; restSec: number };
  restBars: RestBar[];
  bestRestIndex: number;
  bestMoment: { label: string; deltaPct: number; days: (number | null)[]; bestDay: number };
  drop: number[];
};

export function AnalyseView(p: AnalyseData) {
  const last = p.drop.length - 1;
  return (
    <Screen nav={routes.analyse}>
      <Orb size={232} top={140} right={-126} />
      <div class="row analyse__head">
        <h1 class="t-h1 screen__title">{t.analyse.title}</h1>
        <p class="t-label t-label-strong c-muted">{t.analyse.setsCount(formatInt(p.setCount))}</p>
      </div>
      <div class="analyse__filters">
        <FilterTabs items={p.filters} active={p.filter} onChange={p.onFilter} ariaLabel={t.analyse.exerciseFilter} />
      </div>

      <section class="analyse__hero">
        <p class="t-hero-xl">{formatSigned(p.hero.value)}</p>
        <p class="t-label t-label-strong analyse__hero-label">{t.analyse.heroRestLabel(formatDuration(p.hero.restSec))}</p>
      </section>

      <section class="analyse__block analyse__block--first">
        <h2 class="t-label t-label-strong c-muted analyse__block-title">{t.analyse.restToReps}</h2>
        <RestBars rows={p.restBars} bestIndex={p.bestRestIndex} />
      </section>

      <section class="analyse__block">
        <h2 class="t-label t-label-strong c-muted analyse__block-title">{t.analyse.bestMoment}</h2>
        <div class="row">
          <p class="t-h2">{p.bestMoment.label}</p>
          <p class="t-value c-accent">{formatSigned(p.bestMoment.deltaPct, '%')}</p>
        </div>
        <div class="analyse__days"><DayDots values={p.bestMoment.days} bestIndex={p.bestMoment.bestDay} /></div>
      </section>

      <section class="analyse__block">
        <div class="row analyse__drop">
          <div>
          <h2 class="t-label t-label-strong c-muted">{t.analyse.dropPerSet}</h2>
          <p class="t-value-lg analyse__drop-values">
            {p.drop.map((v, i) => (
              <span key={i}>
                {i > 0 ? <span class="analyse__sep"> · </span> : null}
                <span class={i === last ? 'c-accent' : undefined}>{v}</span>
              </span>
            ))}
          </p>
          </div>
          <Sparkline values={p.drop} />
        </div>
      </section>
    </Screen>
  );
}

/** Fase 1: nog geen data. */
export function Analyse() {
  return (
    <Screen nav={routes.analyse}>
      <h1 class="t-h1 screen__title">{t.analyse.title}</h1>
      <p class="t-body c-muted mt-6">{t.analyse.tooLittle}</p>
    </Screen>
  );
}
