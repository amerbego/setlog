import { InsightRow } from '../components/InsightRow';
import { Orb } from '../components/Orb';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { WeekDots, type WeekDay } from '../components/WeekDots';
import { getLastBackupAt } from '../db/backup';
import { getActive, getSession, listExercises, listSessions, listSets, listTemplates } from '../db/repo';
import { config } from '../config';
import { backupReminder } from '../logic/backup';
import { startWorkout } from '../db/workout';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { formatDuration, formatInt, formatShortDate } from '../lib/format';
import { estimateMinutes, nextTemplate, weekDays, weekVolume } from '../logic/train';
import { href, navigate, routes } from '../router/router';

export type HomeData = {
  date: Date;
  next?: { name: string; exercises: number; minutes?: number };
  /** Er loopt een training: hervatten in plaats van starten. */
  resume?: boolean;
  weekVolumeKg?: number;
  week?: WeekDay[];
  insight?: { restSec: number; reps: number };
  /** Er zijn al gelogde of geïmporteerde trainingen. */
  hasHistory?: boolean;
  /** Back-upmelding: dagen sinds de laatste, null = nooit. */
  backupDays?: number | null;
  onStart?: () => void;
};

export function HomeView({ date, next, resume, hasHistory, weekVolumeKg, week, insight, backupDays, onStart }: HomeData) {
  const insightParts = insight ? t.home.insightRest(formatDuration(insight.restSec), insight.reps) : null;
  const label = resume ? t.home.resume : next || hasHistory ? t.home.startTraining : t.home.startFirst;
  return (
    <Screen nav={routes.home}>
      <Orb size={248} top={70} right={-68} />
      <header class="row home__top">
        <span class="t-brand">{t.app.name}</span>
        <span class="t-label t-label-strong c-muted">{formatShortDate(date)}</span>
      </header>

      {next ? (
        <section class="home__today">
          <p class="t-label t-label-strong">{resume ? t.home.busy : t.home.today}</p>
          <h1 class="t-hero home__hero">{next.name}</h1>
          {next.exercises > 0 ? (
            <p class="t-body c-muted home__meta">{t.home.meta(next.exercises, next.minutes)}</p>
          ) : null}
        </section>
      ) : (
        <section class="home__today">
          <p class="t-body">{hasHistory ? t.home.noTemplates : t.home.empty}</p>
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

      {backupDays !== undefined ? (
        <div class="home__insight">
          <InsightRow href={href(routes.settings)} ariaLabel={t.backup.toSettings}>
            {backupDays === null ? t.backup.reminderNever : t.backup.reminder(backupDays)}
          </InsightRow>
        </div>
      ) : insightParts ? (
        <div class="home__insight">
          <InsightRow href={href(routes.analyse)} ariaLabel={t.home.toAnalyse}>
            {insightParts[0]}<strong>{insightParts[1]}</strong>{insightParts[2]}
          </InsightRow>
        </div>
      ) : null}

      {next ? null : <div class="spacer" />}
      <div class="home__action">
        {onStart ? <PrimaryButton label={label} onClick={onStart} /> : <PrimaryButton label={label} href={href(routes.train)} />}
      </div>
    </Screen>
  );
}

async function load() {
  const [active, templates, sessions, sets, exercises, lastBackupAt] = await Promise.all([
    getActive(), listTemplates(), listSessions(), listSets(), listExercises(), getLastBackupAt(),
  ]);
  const activeSession = active ? await getSession(active.sessionId) : undefined;
  return { active, activeSession, templates, sessions, sets, exercises, lastBackupAt };
}

export function Home() {
  const [data] = useLoad(load);
  const now = new Date();
  if (!data) return <HomeView date={now} />;

  const { active, activeSession, templates, sessions, sets, exercises, lastBackupAt } = data;
  const tpl = nextTemplate(templates, sessions);
  const hasHistory = sessions.some((s) => s.endedAt);

  let next: HomeData['next'];
  if (activeSession && active) {
    next = { name: activeSession.name, exercises: active.exerciseIds.length };
  } else if (tpl) {
    next = { name: tpl.name, exercises: tpl.items.length, minutes: estimateMinutes(tpl, exercises) };
  }

  const onStart = async () => {
    if (!active && tpl) await startWorkout(tpl, tpl.name);
    navigate(routes.train);
  };

  return (
    <HomeView
      date={now}
      next={next}
      resume={!!active}
      hasHistory={hasHistory}
      weekVolumeKg={hasHistory ? weekVolume(sessions, sets, now) : undefined}
      week={hasHistory ? weekDays(sessions, sets, now) : undefined}
      backupDays={(() => {
        const r = backupReminder(lastBackupAt, sets.length > 0, now, config.backupReminderDays);
        return r === false ? undefined : r;
      })()}
      onStart={next ? onStart : undefined}
    />
  );
}
