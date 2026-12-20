import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { InsightCard } from '../components/InsightCard';
import { Orb } from '../components/Orb';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProgressBar } from '../components/ProgressBar';
import { Screen } from '../components/Screen';
import { config } from '../config';
import { getLastBackupAt } from '../db/backup';
import { getActive, getSession, listExercises, listSessions, listSets, listTemplates } from '../db/repo';
import type { Exercise, Session, SetEntry, Template } from '../db/schema';
import { startWorkout } from '../db/workout';
import { useLoad } from '../hooks/useLoad';
import { usePrefs } from '../hooks/usePrefs';
import { t } from '../i18n/nl';
import { formatDuration, formatInt } from '../lib/format';
import { restInsight } from '../logic/analytics';
import { backupReminder } from '../logic/backup';
import { completedSessions } from '../logic/progress';
import { estimateMinutes, nextTemplate, weekStart, weekVolume } from '../logic/train';
import { href, navigate, routes } from '../router/router';

export type PlanRow = { day?: string; name: string; done: boolean };

export type HomeData = {
  date: Date;
  name?: string;
  next?: { name: string; detail: string };
  /** Er loopt een training: hervatten in plaats van starten. */
  resume?: boolean;
  week?: { done: number; target: number; volumeKg: number; rows: PlanRow[] };
  insight?: { restSec: number; reps: number };
  /** Er zijn al gelogde of geïmporteerde trainingen. */
  hasHistory?: boolean;
  /** Back-upmelding: dagen sinds de laatste, null = nooit. */
  backupDays?: number | null;
  onStart?: () => void;
};

function greeting(d: Date): string {
  const h = d.getHours();
  const g = t.home.greeting;
  return h < 5 ? g.night : h < 12 ? g.morning : h < 18 ? g.afternoon : g.evening;
}

export function HomeView({ date, name, next, resume, week, insight, hasHistory, backupDays, onStart }: HomeData) {
  return (
    <Screen nav={routes.home} class="home">
      <Orb size={340} top={-90} right={-150} />
      <header class="home__top">
        <span class="t-brand">{t.app.name}</span>
        <a class="icon-button icon-button--glass" href={href(routes.train)} aria-label={t.home.chooseWorkout}>
          <Icon name="plus" />
        </a>
      </header>

      <h1 class="t-hero home__greeting">
        {greeting(date)}{name ? ',' : '.'}
        {name ? <><br />{name}.</> : null}
      </h1>

      {next ? (
        <a
          class="card card--hero glass home__hero"
          href={href(routes.train)}
          onClick={(e) => { if (onStart) { e.preventDefault(); onStart(); } }}
        >
          <span class="home__hero-text">
            <span class="t-label c-muted">{resume ? t.home.busy : t.home.next}</span>
            <span class="t-h1">{next.name}</span>
            <span class="t-body-sm c-muted">{next.detail}</span>
          </span>
          <span class="home__go" aria-hidden="true"><Icon name="arrow-right" /></span>
          <span class="sr-only">{resume ? t.home.resume : t.home.startNow(next.name)}</span>
        </a>
      ) : (
        <Card class="home__hero home__empty">
          <p class="t-body">{hasHistory ? t.home.noTemplates : t.home.empty}</p>
          <div class="mt-4">
            <PrimaryButton label={hasHistory ? t.home.chooseWorkout : t.home.startFirst} href={href(routes.train)} />
          </div>
        </Card>
      )}

      {week ? (
        <Card class="home__week">
          <div class="card-head">
            <h2 class="t-h3">{t.home.thisWeek}</h2>
            <span class="t-body-sm c-muted">{t.home.sessionsOf(week.done, week.target)}</span>
          </div>
          <div class="mt-3"><ProgressBar value={week.done} max={week.target} ariaLabel={t.home.sessionsOf(week.done, week.target)} /></div>
          {week.rows.length ? (
            <ul class="plan mt-3">
              {week.rows.map((r, i) => (
                <li key={i} class={`plan__row ${r.done ? 'is-done' : ''}`}>
                  <span class="plan__day t-body-sm">{r.day ?? ''}</span>
                  <span class="plan__name t-body">{r.name}</span>
                  <span class={`set-row__check ${r.done ? 'is-done' : ''}`} aria-label={r.done ? t.home.done : t.home.planned}>
                    {r.done ? <Icon name="check" /> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {week.volumeKg > 0 ? <p class="t-body-sm c-muted mt-3">{t.home.volumeLine(formatInt(week.volumeKg))}</p> : null}
        </Card>
      ) : null}

      {backupDays !== undefined ? (
        <div class="home__insight">
          <InsightCard
            icon="arrow-up-right"
            sentence
            value={backupDays === null ? t.backup.reminderNever : t.backup.reminder(backupDays)}
            caption={t.settings.backup}
            href={href(routes.profile)}
          />
        </div>
      ) : insight ? (
        <div class="home__insight">
          <InsightCard
            icon="trend-up"
            sentence
            value={t.home.insightRest(formatDuration(insight.restSec), insight.reps).join('')}
            caption={t.progress.toAnalyseCaption}
            href={href(routes.analyse)}
          />
        </div>
      ) : null}
    </Screen>
  );
}

/* ── Data ─────────────────────────────────────────────────── */

async function load() {
  const [active, templates, sessions, sets, exercises, lastBackupAt] = await Promise.all([
    getActive(), listTemplates(), listSessions(), listSets(), listExercises(), getLastBackupAt(),
  ]);
  const activeSession = active ? await getSession(active.sessionId) : undefined;
  return { active, activeSession, templates, sessions, sets, exercises, lastBackupAt };
}

/** Spiergroepen van een training, of het aantal oefeningen en minuten. */
function templateDetail(tpl: Template, exercises: Exercise[]): string {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const groups = [...new Set(tpl.items.map((i) => byId.get(i.exerciseId)?.muscleGroup?.trim()).filter(Boolean))];
  if (groups.length) return groups.slice(0, 3).join(' / ');
  return t.home.meta(tpl.items.length, estimateMinutes(tpl, exercises) || undefined);
}

/** Deze week: gedane trainingen (dag + naam) en de geplande rest uit het schema. */
export function weekPlan(templates: Template[], sessions: Session[], sets: SetEntry[], now: Date, target: number) {
  const start = weekStart(now).getTime();
  const done = completedSessions(sessions, sets)
    .filter((s) => Date.parse(s.startedAt) >= start)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const rows: PlanRow[] = done.map((s) => ({
    day: t.days.shortName[(new Date(s.startedAt).getDay() + 6) % 7],
    name: s.name,
    done: true,
  }));
  const ordered = [...templates].sort((a, b) => a.order - b.order);
  const first = nextTemplate(templates, sessions);
  if (first && ordered.length) {
    const i0 = ordered.findIndex((x) => x.id === first.id);
    for (let k = 0; k < Math.max(0, target - done.length); k++) {
      rows.push({ name: ordered[(i0 + k) % ordered.length].name, done: false });
    }
  }
  return { done: done.length, rows };
}

export function Home() {
  const [data] = useLoad(load);
  const prefs = usePrefs();
  const now = new Date();
  if (!data) return <HomeView date={now} name={prefs.name} />;

  const { active, activeSession, templates, sessions, sets, exercises, lastBackupAt } = data;
  const tpl = nextTemplate(templates, sessions);
  const hasHistory = completedSessions(sessions, sets).length > 0;

  let next: HomeData['next'];
  if (activeSession && active) {
    next = { name: activeSession.name, detail: t.home.meta(active.exerciseIds.length) };
  } else if (tpl) {
    next = { name: tpl.name, detail: templateDetail(tpl, exercises) };
  }

  const onStart = async () => {
    if (!active && tpl) await startWorkout(tpl, tpl.name);
    navigate(routes.train);
  };

  const plan = weekPlan(templates, sessions, sets, now, prefs.weeklyTarget);
  const reminder = backupReminder(lastBackupAt, sets.length > 0, now, config.backupReminderDays);

  return (
    <HomeView
      date={now}
      name={prefs.name}
      next={next}
      resume={!!active}
      hasHistory={hasHistory}
      week={hasHistory || templates.length ? { ...plan, target: prefs.weeklyTarget, volumeKg: weekVolume(sessions, sets, now) } : undefined}
      insight={restInsight({ sessions, sets }) ?? undefined}
      backupDays={reminder === false ? undefined : reminder}
      onStart={next ? onStart : undefined}
    />
  );
}
