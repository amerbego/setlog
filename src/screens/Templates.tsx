import { useEffect, useState } from 'preact/hooks';
import { ExercisePicker } from '../components/ExercisePicker';
import { ListRow } from '../components/ListRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { Stepper } from '../components/Stepper';
import { TextButton } from '../components/TextButton';
import { TextField } from '../components/TextField';
import { TopBar } from '../components/TopBar';
import { config } from '../config';
import {
  createExercise, createTemplate, deleteTemplate, getTemplate, listExercises, listTemplates, moveTemplate, saveTemplate,
} from '../db/repo';
import type { Exercise, Template, TemplateItem } from '../db/schema';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { estimateMinutes } from '../logic/train';
import { href, navigate, routes } from '../router/router';

/* ── Lijst ────────────────────────────────────────────────── */

export function Templates() {
  const [data] = useLoad(() => Promise.all([listTemplates(), listExercises()]));
  const [name, setName] = useState('');
  const [templates, exercises] = data ?? [[], []];

  const add = async (e: Event) => {
    e.preventDefault();
    if (!name.trim()) return;
    const tpl = await createTemplate(name);
    navigate(routes.template.replace(':id', tpl.id));
  };

  return (
    <Screen>
      <TopBar title="" backHref={routes.settings} />
      <h1 class="t-h1 mt-6">{t.templates.title}</h1>

      <form class="inline-form mt-8" onSubmit={add}>
        <TextField label={t.templates.newPlaceholder} hideLabel placeholder={t.templates.newPlaceholder} value={name} onInput={setName} />
        <TextButton label={t.templates.add} submit />
      </form>

      <div class="mt-8">
        {data && templates.length === 0 ? <p class="t-body c-muted">{t.templates.empty}</p> : null}
        {templates.map((tpl) => (
          <ListRow
            key={tpl.id}
            label={tpl.name}
            detail={`${t.train.exercisesCount(tpl.items.length)} · ${estimateMinutes(tpl, exercises)} min`}
            href={href(routes.template.replace(':id', tpl.id))}
          />
        ))}
      </div>
    </Screen>
  );
}

/* ── Eén training bewerken ────────────────────────────────── */

export function TemplateEdit({ id }: { id: string }) {
  const [data, reload] = useLoad(() => Promise.all([getTemplate(id), listExercises(), listTemplates()]), [id]);
  const [tpl, setTpl] = useState<Template | null>(null);
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  useEffect(() => { if (data) setTpl(data[0] ?? null); }, [data]);
  if (!data) return <Screen><span /></Screen>;
  const exercises = data[1];
  const templateCount = data[2].length;
  if (!tpl) {
    return (
      <Screen>
        <TopBar title="" backHref={routes.templates} />
        <p class="t-body mt-6">{t.templates.notFound}</p>
      </Screen>
    );
  }
  const exMap = new Map(exercises.map((e) => [e.id, e]));

  const save = async (next: Template) => {
    setTpl(next);
    await saveTemplate(next);
  };
  const addItem = async (exerciseId: string) => {
    await save({
      ...tpl,
      items: [...tpl.items, { exerciseId, targetSets: config.defaultTargetSets, targetReps: config.defaultTargetReps }],
    });
    setPicker(false);
  };
  const create = async (name: string) => {
    const e = await createExercise(name);
    reload();
    await addItem(e.id);
  };
  const updateItem = (i: number, item: TemplateItem | null) => {
    const items = [...tpl.items];
    if (item) items[i] = item;
    else items.splice(i, 1);
    save({ ...tpl, items });
  };
  const moveItem = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tpl.items.length) return;
    const items = [...tpl.items];
    [items[i], items[j]] = [items[j], items[i]];
    save({ ...tpl, items });
    setEditing(j);
  };
  const remove = async () => {
    if (!confirm(t.templates.confirmDelete(tpl.name))) return;
    await deleteTemplate(tpl.id);
    navigate(routes.templates);
  };
  const others = exercises.filter((e) => !e.archived && !tpl.items.some((i) => i.exerciseId === e.id));

  return (
    <Screen>
      <TopBar title="" backHref={routes.templates} />
      <div class="mt-6">
        <TextField
          label={t.templates.name}
          value={tpl.name}
          onInput={(name) => setTpl({ ...tpl, name })}
          onBlur={() => tpl.name.trim() && saveTemplate({ ...tpl, name: tpl.name.trim() })}
        />
      </div>

      <div class="mt-8">
        {tpl.items.length === 0 ? <p class="t-body c-muted">{t.templates.noItems}</p> : null}
        {tpl.items.map((item, i) => (
          <ListRow
            key={`${item.exerciseId}-${i}`}
            label={exMap.get(item.exerciseId)?.name ?? '–'}
            value={t.templates.item(item.targetSets, item.targetReps)}
            onClick={() => setEditing(i)}
          />
        ))}
      </div>

      {templateCount > 1 ? (
        <div class="template__order mt-8">
          <TextButton label={t.templates.earlierInSchedule} muted onClick={() => moveTemplate(tpl.id, -1)} />
          <TextButton label={t.templates.laterInSchedule} muted onClick={() => moveTemplate(tpl.id, 1)} />
        </div>
      ) : null}
      <div class="spacer" />
      <div class="sheet__actions mt-8">
        <PrimaryButton label={t.train.addExercise} onClick={() => setPicker(true)} />
        <TextButton label={t.templates.delete} muted onClick={remove} />
      </div>

      <Sheet open={picker} title={t.train.addExercise} onClose={() => setPicker(false)}>
        <ExercisePicker others={others} onPick={addItem} onCreate={create} />
      </Sheet>

      <ItemEditor
        item={editing != null ? tpl.items[editing] ?? null : null}
        exercise={editing != null ? exMap.get(tpl.items[editing]?.exerciseId) : undefined}
        onChange={(item) => editing != null && updateItem(editing, item)}
        onRemove={() => { if (editing != null) updateItem(editing, null); setEditing(null); }}
        onMove={(dir) => editing != null && moveItem(editing, dir)}
        onClose={() => setEditing(null)}
      />
    </Screen>
  );
}

function ItemEditor({ item, exercise, onChange, onRemove, onMove, onClose }: {
  item: TemplateItem | null;
  exercise?: Exercise;
  onChange: (item: TemplateItem) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={!!item} title={exercise?.name ?? ''} onClose={onClose}>
      {item ? (
        <>
          <div class="train__steppers">
            <Stepper label={t.templates.sets} value={item.targetSets} step={1} min={1} max={20} onChange={(targetSets) => onChange({ ...item, targetSets })} />
            <Stepper label={t.templates.reps} value={item.targetReps} step={1} min={1} max={config.maxReps} onChange={(targetReps) => onChange({ ...item, targetReps })} />
          </div>
          <div class="template__order">
            <TextButton label={t.templates.earlier} onClick={() => onMove(-1)} />
            <TextButton label={t.templates.later} onClick={() => onMove(1)} />
          </div>
          <div class="sheet__actions">
            <PrimaryButton label={t.train.save} onClick={onClose} />
            <TextButton label={t.templates.remove} muted onClick={onRemove} />
          </div>
        </>
      ) : null}
    </Sheet>
  );
}

