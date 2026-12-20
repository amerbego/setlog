import { InsightRow } from '../components/InsightRow';
import { Orb } from '../components/Orb';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { WeekDots, type WeekDay } from '../components/WeekDots';
import { t } from '../i18n/nl';
import { formatDuration, formatInt, formatShortDate } from '../lib/format';
import { href, routes } from '../router/router';

export type HomeData = {
  date: Date;
  next?: { name: string; exercises: number; minutes: number };
  weekVolumeKg?: number;
  week?: WeekDay[];
  insight?: { restSec: number; reps: number };
};

export function HomeView({ date, next, weekVolumeKg, week, insight }: HomeData) {
  const insightParts = insight ? t.home.insightRest(formatDuration(insight.restSec), insight.reps) : null;
  return (
    <Screen nav={routes.home}>
      <Orb size={248} top={70} right={-68} />
      <header class="row home__top">
        <span class="t-brand">{t.app.name}</span>
        <span class="t-label t-label-strong c-muted">{formatShortDate(date)}</span>
      </header>

      {next ? (
        <section class="home__today">
          <p class="t-label t-label-strong">{t.home.today}</p>
          <h1 class="t-hero home__hero">{next.name}</h1>
          <p class="t-body c-muted home__meta">{t.home.meta(next.exercises, next.minutes)}</p>
        </section>
      ) : (
        <section class="home__today">
          <p class="t-body">{t.home.empty}</p>
        </section>
      )}

      {weekVolumeKg != null && week ? (
        <section class="home__week">
          <div class="row">
            <p class="t-h2 t-h2-lg">{formatInt(weekVolumeKg)}<span class="t-unit">{t.units.kg}</span></p>
            <p class="t-label t-label-strong c-muted">{t.home.thisWeek}</p>
          </div>
          <div class="home__dots"><WeekDots days={week} /></div>
        </section>
      ) : null}

      {insightParts ? (
        <div class="home__insight">
          <InsightRow href={href(routes.analyse)} ariaLabel={t.home.toAnalyse}>
            {insightParts[0]}<strong>{insightParts[1]}</strong>{insightParts[2]}
          </InsightRow>
        </div>
      ) : null}

      {next ? null : <div class="spacer" />}
      <div class="home__action">
        <PrimaryButton label={next ? t.home.startTraining : t.home.startFirst} href={href(routes.train)} />
      </div>
    </Screen>
  );
}

/** Fase 1: nog geen data, dus de lege staat. */
export function Home() {
  return <HomeView date={new Date()} />;
}
