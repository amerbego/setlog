import { useEffect, useRef, useState } from 'preact/hooks';
import { Card } from '../components/Card';
import { ExercisePicker } from '../components/ExercisePicker';
import { Icon } from '../components/Icon';
import { Orb } from '../components/Orb';
import { ListRow } from '../components/ListRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SetRow } from '../components/SetRow';
import { Sheet } from '../components/Sheet';
import { Stepper } from '../components/Stepper';
import { TextButton } from '../components/TextButton';
import { TimerRing } from '../components/TimerRing';
import { TopBar } from '../components/TopBar';
import { config } from '../config';
import {
  createExercise, getActive, getSession, getTemplate, listExercises, listTemplates,
  saveSet, setsForSession,
} from '../db/repo';
import type { ActiveWorkout, Exercise, Session, SetEntry, Template } from '../db/schema';
import {
  addExerciseToWorkout, adjustTimer, finishWorkout, logSet, previousSessionSets, removeSet, startWorkout,
  stopTimer, updateActive,
} from '../db/workout';
import { useLoad } from '../hooks/useLoad';
import { useNow } from '../hooks/useNow';
import { useWakeLock } from '../hooks/useWakeLock';
import { t } from '../i18n/nl';
import { getPrefs } from '../lib/prefs';
import { formatDuration, formatKg, formatSetIndex } from '../lib/format';
import { estimateMinutes, prefill, previousSummary, setsOfExercise, timerState } from '../logic/train';
import { href, navigate, routes } from '../router/router';
import { syncNow } from '../sync';

/* ── Presentatie ──────────────────────────────────────────── */

export type TrainData = {
  workoutName: string;
  elapsedSec: number;
  /** Leeg = nog geen oefening gekozen. */
  exerciseName?: string;
  previous?: { kg: number; reps: number[] } | null;
  rest?: { remainingSec: number; targetSec: number };
  /** Rustdoel als er geen timer loopt. */
  restTargetSec?: number;
  /** Opgeslagen sets van deze oefening; resting = de rust na deze set loopt nu. */
  sets: { kg: number; reps: number; restSec?: number | null; resting?: boolean }[];
  /** Doel aantal sets uit het schema (voor de geplande rijen). */
  targetSets?: number;
  kg: number;
  reps: number;
  onKg: (kg: number) => void;
  onReps: (reps: number) => void;
  onSave?: () => void;
  onDone?: () => void;
  onBack?: () => void;
  onRestAdjust?: (deltaSec: number) => void;
  onRestStop?: () => void;
  onTitleClick?: () => void;
  onSetClick?: (index: number) => void;
  onSwipe?: (dir: 1 | -1) => void;
};

export function TrainView(p: TrainData) {
  const rest = p.rest;
  const target = rest?.targetSec ?? p.restTargetSec ?? config.defaultRestSec;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent) => { swiped.current = false; swipe.current = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || !p.onSwipe) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const threshold = parseFloat(getComputedStyle(e.currentTarget as Element).getPropertyValue('--swipe-threshold')) || 0;
    if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped.current = true;
      p.onSwipe(dx < 0 ? 1 : -1);
    }
  };
  // Na een veeg geen tik op de titel uitvoeren.
  const onClickCapture = (e: MouseEvent) => {
    if (!swiped.current) return;
    swiped.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const n = p.sets.length;
  const total = Math.max(p.targetSets ?? 0, n + 1);
  const planned = Math.max(0, total - n - 1);

  return (
    <Screen class="train">
      <TopBar
        title={t.train.workoutLine(p.workoutName, formatDuration(p.elapsedSec))}
        backHref={routes.home}
        onBack={p.onBack}
        actionLabel={t.train.done}
        onAction={p.onDone}
      />

      <div class="train__timer">
        <Orb size={300} top={-40} right={-110} />
        <TimerRing progress={rest ? rest.remainingSec / rest.targetSec : 1}>
          <span class="t-label c-muted">{t.train.restLabel}</span>
          <span class="t-display-sm" role="timer" aria-live="off">{formatDuration(rest ? Math.ceil(rest.remainingSec) : target)}</span>
          <span class="t-body-sm c-muted">{t.train.target(formatDuration(target))}</span>
        </TimerRing>
        <div class="train__timer-actions">
          <TextButton variant="pill" label={t.train.minus} onClick={() => p.onRestAdjust?.(-config.timerAdjustSec)} disabled={!rest} />
          <TextButton variant="pill" label={t.train.plus} onClick={() => p.onRestAdjust?.(config.timerAdjustSec)} disabled={!rest} />
          <TextButton variant="accent" label={t.train.stop} onClick={p.onRestStop} disabled={!rest} />
        </div>
      </div>

      <Card class="train__panel">
        <div class="train__swipe" onClickCapture={onClickCapture} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { swipe.current = null; }}>
          <div class="card-head">
            <button type="button" class="train__title-button" onClick={p.onTitleClick} aria-label={`${p.exerciseName ?? t.train.noExercise}, ${t.train.pickExercise}`}>
              <h1 class="t-h2 train__title">{p.exerciseName ?? t.train.pickExercise}</h1>
              <Icon name="chevron-down" class="train__title-chevron" />
            </button>
            {p.exerciseName ? <span class="t-body-sm c-muted train__setof">{t.train.setOf(n + 1, total)}</span> : null}
          </div>
          {p.previous ? (
            <p class="t-body-sm c-muted train__previous">{t.train.previousLine(formatKg(p.previous.kg), p.previous.reps)}</p>
          ) : null}
        </div>

        {p.exerciseName ? (
          <>
            <div class="train__sets">
              {p.sets.map((s, i) => (
                <SetRow
                  key={i}
                  index={i + 1}
                  kg={s.kg}
                  reps={s.reps}
                  restSec={s.restSec}
                  resting={s.resting}
                  state="done"
                  onClick={p.onSetClick ? () => p.onSetClick!(i) : undefined}
                  ariaLabel={t.train.editSet(formatSetIndex(i + 1))}
                />
              ))}
              <SetRow index={n + 1} kg={p.kg} reps={p.reps} state="current" />
              {Array.from({ length: planned }, (_, i) => (
                <SetRow key={`p${i}`} index={n + 2 + i} kg={p.kg} reps={p.reps} state="planned" />
              ))}
            </div>

            <div class="train__steppers">
              <Stepper label={t.train.kilo} value={p.kg} step={config.kgStep} max={config.maxKg} onChange={p.onKg} format={formatKg} />
              <Stepper label={t.train.reps} value={p.reps} step={config.repsStep} min={1} max={config.maxReps} onChange={p.onReps} />
            </div>
          </>
        ) : null}
      </Card>

      <div class="spacer" />
      <div class="train__action">
        {p.exerciseName
          ? <PrimaryButton label={t.train.saveSet(n + 1)} onClick={p.onSave} />
          : <PrimaryButton label={t.train.pickExercise} onClick={p.onTitleClick} />}
      </div>
    </Screen>
  );
}

/* ── Data ─────────────────────────────────────────────────── */

type Loaded =
  | { active: null; templates: Template[]; exercises: Exercise[] }
  | { active: ActiveWorkout; session: Session; template?: Template; exercises: Exercise[]; sets: SetEntry[] };

async function load(): Promise<Loaded> {
  const [active, exercises] = await Promise.all([getActive(), listExercises()]);
  if (!active) return { active: null, templates: await listTemplates(), exercises };
  const session = await getSession(active.sessionId);
  if (!session) return { active: null, templates: await listTemplates(), exercises };
  const template = session.templateId ? await getTemplate(session.templateId) : undefined;
  return { active, session, template, exercises, sets: await setsForSession(session.id) };
}

export function Train() {
  const [data, reload] = useLoad(load);
  if (!data) return <Screen><span /></Screen>;
  if (!data.active) return <TrainStart templates={data.templates} exercises={data.exercises} onStarted={reload} />;
  return <ActiveTrain key={data.active.sessionId} {...data} onFinished={() => navigate(routes.home)} />;
}

/* ── Geen lopende training: kiezen wat je gaat doen ──────── */

function TrainStart({ templates, exercises, onStarted }: { templates: Template[]; exercises: Exercise[]; onStarted: () => void }) {
  const start = async (tpl: Template | null) => {
    await startWorkout(tpl, t.train.emptyWorkoutName);
    onStarted();
  };
  return (
    <Screen nav={routes.home}>
      <TopBar title="" backHref={routes.home} />
      <h1 class="t-h1 mt-2">{t.train.chooseTitle}</h1>
      <Card variant="flush" class="mt-6">
        {templates.map((tpl) => (
          <ListRow
            key={tpl.id}
            label={tpl.name}
            detail={`${t.train.exercisesCount(tpl.items.length)} · ${estimateMinutes(tpl, exercises)} min`}
            value={t.train.start}
            onClick={() => start(tpl)}
          />
        ))}
        <ListRow label={t.train.emptyWorkout} value={t.train.start} onClick={() => start(null)} />
      </Card>
      <Card variant="flush">
        <ListRow label={t.templates.title} href={href(routes.templates)} />
        <ListRow label={t.exercises.title} href={href(routes.exercises)} />
      </Card>
    </Screen>
  );
}

/* ── Lopende training ─────────────────────────────────────── */

type ActiveProps = Extract<Loaded, { active: ActiveWorkout }> & { onFinished: () => void };

function ActiveTrain(props: ActiveProps) {
  const { session, template } = props;
  const [active, setActive] = useState(props.active);
  const [sets, setSets] = useState(props.sets);
  const [exercises, setExercises] = useState(props.exercises);
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<SetEntry | null>(null);
  const busy = useRef(false);

  const now = useNow(500);
  useWakeLock(true);

  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const currentId = active.exerciseIds[active.current] as string | undefined;
  const exercise = currentId ? exMap.get(currentId) : undefined;
  const targetReps = template?.items.find((i) => i.exerciseId === currentId)?.targetReps;

  const [prevSets] = useLoad(
    () => (currentId ? previousSessionSets(currentId, session.id) : Promise.resolve([])),
    [currentId],
  );

  const values = currentId
    ? prefill(currentId, sets, prevSets ?? [], active.draft, targetReps)
    : { kg: config.defaultKg, reps: config.defaultReps };

  const timer = timerState(active.timer, now);
  const running = timer?.running ? timer : null;

  // Trillen bij het rustdoel (waar het apparaat het kan).
  const alerted = useRef<string | null>(null);
  useEffect(() => {
    if (running?.done && active.timer && alerted.current !== active.timer.setId) {
      alerted.current = active.timer.setId;
      if (getPrefs().vibrate) navigator.vibrate?.([200, 100, 200]);
    }
  }, [running?.done, active.timer?.setId]);

  const own = currentId ? setsOfExercise(sets, currentId) : [];

  const refreshSets = async () => setSets(await setsForSession(session.id));
  const persist = async (next: ActiveWorkout) => setActive(await updateActive(next));

  const setValue = (field: 'kg' | 'reps') => (v: number) => {
    if (!currentId) return;
    persist({ ...active, draft: { ...active.draft, [currentId]: { ...values, [field]: v } } });
  };

  const save = async () => {
    if (!currentId || busy.current) return;
    busy.current = true;
    try {
      const { active: next } = await logSet(active, currentId, values.kg, values.reps);
      setActive(next);
      await refreshSets();
    } finally {
      busy.current = false;
    }
  };

  const done = async () => {
    if (sets.length === 0 && !confirm(t.train.finishEmpty)) return;
    await finishWorkout(active);
    void syncNow();
    props.onFinished();
  };

  const swipeTo = (dir: 1 | -1) => {
    const n = active.exerciseIds.length;
    if (n < 2) return;
    persist({ ...active, current: (active.current + dir + n) % n });
  };

  const pick = async (exerciseId: string) => {
    setActive(await addExerciseToWorkout(active, exerciseId));
    setPicker(false);
  };
  const create = async (name: string) => {
    const e = await createExercise(name);
    setExercises(await listExercises());
    await pick(e.id);
  };

  const inWorkout = active.exerciseIds
    .map((id) => exMap.get(id))
    .filter((e): e is Exercise => !!e)
    .map((e) => ({ exercise: e, detail: t.train.setsDone(setsOfExercise(sets, e.id).length) }));
  const others = exercises.filter((e) => !e.archived && !active.exerciseIds.includes(e.id));

  return (
    <>
      <TrainView
        workoutName={session.name}
        elapsedSec={(now - Date.parse(session.startedAt)) / 1000}
        exerciseName={exercise?.name}
        previous={currentId && prevSets ? previousSummary(prevSets, currentId) : null}
        rest={running ? { remainingSec: running.remainingSec, targetSec: running.targetSec } : undefined}
        restTargetSec={exercise?.defaultRestSec}
        sets={own.map((s) => ({
          kg: s.kg,
          reps: s.reps,
          restSec: s.restAfterSec ?? null,
          resting: !!running && active.timer?.setId === s.id,
        }))}
        targetSets={template?.items.find((i) => i.exerciseId === currentId)?.targetSets}
        kg={values.kg}
        reps={values.reps}
        onKg={setValue('kg')}
        onReps={setValue('reps')}
        onSave={save}
        onDone={done}
        onBack={() => navigate(routes.home)}
        onRestAdjust={async (d) => setActive(await adjustTimer(active, d))}
        onRestStop={async () => setActive(await stopTimer(active))}
        onTitleClick={() => setPicker(true)}
        onSetClick={(i) => setEditing(own[i])}
        onSwipe={swipeTo}
      />

      <Sheet open={picker} title={t.train.pickExercise} onClose={() => setPicker(false)}>
        <ExercisePicker current={inWorkout} others={others} onPick={pick} onCreate={create} />
      </Sheet>

      <SetEditor
        set={editing}
        onClose={() => setEditing(null)}
        onSave={async (s) => { await saveSet(s); await refreshSets(); setEditing(null); }}
        onDelete={async (s) => { setActive(await removeSet(active, s.id)); await refreshSets(); setEditing(null); }}
      />
    </>
  );
}

/* ── Set aanpassen ────────────────────────────────────────── */

export function SetEditor({ set, onClose, onSave, onDelete }: {
  set: SetEntry | null;
  onClose: () => void;
  onSave: (s: SetEntry) => void;
  onDelete: (s: SetEntry) => void;
}) {
  const [draft, setDraft] = useState<SetEntry | null>(set);
  useEffect(() => setDraft(set), [set]);
  const d = draft;
  return (
    <Sheet open={!!set} title={set ? t.train.editSet(formatSetIndex(set.order)) : ''} onClose={onClose}>
      {d ? (
        <>
          <div class="train__steppers">
            <Stepper label={t.train.kilo} value={d.kg} step={config.kgStep} max={config.maxKg} format={formatKg} onChange={(kg) => setDraft({ ...d, kg })} />
            <Stepper label={t.train.reps} value={d.reps} step={config.repsStep} min={1} max={config.maxReps} onChange={(reps) => setDraft({ ...d, reps })} />
          </div>
          <Stepper
            label={t.train.restSec}
            value={d.restAfterSec ?? 0}
            step={config.restStepSec}
            max={60 * 60}
            format={(v) => (v === 0 && d.restAfterSec == null ? '–' : formatDuration(v))}
            onChange={(v) => setDraft({ ...d, restAfterSec: v })}
          />
          <div class="sheet__actions">
            <PrimaryButton label={t.train.save} onClick={() => onSave(d)} />
            <TextButton label={t.train.deleteSet} muted onClick={() => onDelete(d)} />
          </div>
        </>
      ) : null}
    </Sheet>
  );
}

