import { useState } from 'preact/hooks';
import { Card } from '../components/Card';
import { ListRow } from '../components/ListRow';
import { Screen } from '../components/Screen';
import { SetRow } from '../components/SetRow';
import { TextButton } from '../components/TextButton';
import { TopBar } from '../components/TopBar';
import { ValueRow } from '../components/ValueRow';
import {
  deleteSession, deleteSet, getSession, listExercises, listSessions, listSets, saveSet, setsForSession,
} from '../db/repo';
import type { Exercise, Session, SetEntry } from '../db/schema';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { formatInt, formatShortDate } from '../lib/format';
import { completedSessions } from '../logic/progress';
import { volume } from '../logic/train';
import { goBack, href, navigate, routes } from '../router/router';
import { syncNow } from '../sync';
import { SetEditor } from './Train';

function minutes(s: Session): number | null {
  if (!s.endedAt || s.source === 'import') return null;
  return Math.max(1, Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60_000));
}

const monthLabel = (d: Date) => `${t.months.long[d.getMonth()]} ${d.getFullYear()}`;

/* ── Lijst ───────────────────────────────────────────────── */

async function loadList() {
  const [sessions, sets] = await Promise.all([listSessions(), listSets()]);
  const done = completedSessions(sessions, sets).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const bySession = new Map<string, SetEntry[]>();
  for (const s of sets) {
    if (!bySession.has(s.sessionId)) bySession.set(s.sessionId, []);
    bySession.get(s.sessionId)!.push(s);
  }
  return { sessions: done, bySession };
}

export function History() {
  const [data] = useLoad(loadList);
  const groups: { month: string; items: Session[] }[] = [];
  for (const s of data?.sessions ?? []) {
    const m = monthLabel(new Date(s.startedAt));
    if (!groups.length || groups[groups.length - 1].month !== m) groups.push({ month: m, items: [] });
    groups[groups.length - 1].items.push(s);
  }
  return (
    <Screen nav={routes.history}>
      <h1 class="t-h1 screen__title">{t.history.title}</h1>
      {data && !data.sessions.length ? <Card class="mt-6"><p class="t-body c-muted">{t.history.empty}</p></Card> : null}
      {groups.map((g) => (
        <section key={g.month}>
          <h2 class="t-label c-muted section-label">{g.month}</h2>
          <Card variant="flush">
            {g.items.map((s) => {
              const sets = data!.bySession.get(s.id) ?? [];
              return (
                <ListRow
                  key={s.id}
                  label={s.name}
                  detail={`${formatShortDate(new Date(s.startedAt))} · ${t.history.meta(minutes(s), sets.length)}`}
                  value={`${formatInt(volume(sets))} ${t.units.kg}`}
                  href={href(`/history/${encodeURIComponent(s.id)}`)}
                />
              );
            })}
          </Card>
        </section>
      ))}
    </Screen>
  );
}

/* ── Eén training ─────────────────────────────────────────── */

async function loadOne(id: string) {
  const [session, sets, exercises] = await Promise.all([getSession(id), setsForSession(id), listExercises()]);
  return { session, sets, exercises };
}

export function SessionDetail({ id }: { id: string }) {
  const [data, reload] = useLoad(() => loadOne(id), [id]);
  const [editing, setEditing] = useState<SetEntry | null>(null);
  if (!data) return <Screen><span /></Screen>;
  const { session, sets, exercises } = data;
  if (!session) {
    return (
      <Screen>
        <TopBar title="" backHref={routes.history} />
        <p class="t-body mt-8">{t.history.notFound}</p>
      </Screen>
    );
  }
  const exMap = new Map<string, Exercise>(exercises.map((e) => [e.id, e]));
  const order: string[] = [];
  for (const s of sets) if (!order.includes(s.exerciseId)) order.push(s.exerciseId);
  const date = formatShortDate(new Date(session.startedAt));
  const min = minutes(session);

  const remove = async () => {
    if (!confirm(t.history.confirmDelete(session.name, date))) return;
    await deleteSession(session.id);
    void syncNow();
    navigate(routes.history);
  };
  const removeSet = async (s: SetEntry) => {
    await deleteSet(s.id);
    // Setnummers van deze oefening opnieuw 1, 2, 3…
    const rest = sets.filter((x) => x.exerciseId === s.exerciseId && x.id !== s.id).sort((a, b) => a.order - b.order);
    for (const [i, x] of rest.entries()) if (x.order !== i + 1) await saveSet({ ...x, order: i + 1 });
    void syncNow();
    setEditing(null);
    reload();
  };

  return (
    <Screen>
      <TopBar title={date} backHref={routes.history} onBack={() => goBack(routes.history)} />
      <h1 class="t-h1 mt-2">{session.name}</h1>
      <Card class="mt-6">
        <ValueRow label={t.history.started} value={`${date} · ${new Date(session.startedAt).toTimeString().slice(0, 5)}`} />
        {min != null ? <ValueRow label={t.history.duration} value={`${min} min`} /> : null}
        <ValueRow label={t.history.volume} value={`${formatInt(volume(sets))} ${t.units.kg}`} />
        {session.source === 'import' ? <ValueRow label={t.history.imported} value={t.history.yes} /> : null}
      </Card>
      {order.map((exId) => (
        <Card key={exId}>
          <h2 class="t-h3 section-title">{exMap.get(exId)?.name ?? '–'}</h2>
          {sets.filter((s) => s.exerciseId === exId).sort((a, b) => a.order - b.order).map((s) => (
            <SetRow
              key={s.id}
              index={s.order}
              kg={s.kg}
              reps={s.reps}
              restSec={s.restAfterSec ?? null}
              onClick={() => setEditing(s)}
              ariaLabel={t.history.editSet(exMap.get(exId)?.name ?? '', s.order)}
            />
          ))}
        </Card>
      ))}
      <div class="mt-6 center">
        <TextButton variant="danger" label={t.history.delete} onClick={remove} />
      </div>
      <SetEditor
        set={editing}
        onClose={() => setEditing(null)}
        onSave={async (s) => { await saveSet(s); void syncNow(); setEditing(null); reload(); }}
        onDelete={removeSet}
      />
    </Screen>
  );
}

