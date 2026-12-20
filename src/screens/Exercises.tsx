import { useEffect, useState } from 'preact/hooks';
import { ListRow } from '../components/ListRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { Stepper } from '../components/Stepper';
import { TextButton } from '../components/TextButton';
import { TextField } from '../components/TextField';
import { TopBar } from '../components/TopBar';
import { config } from '../config';
import { createExercise, listExercises, saveExercise } from '../db/repo';
import type { Exercise } from '../db/schema';
import { useLoad } from '../hooks/useLoad';
import { t } from '../i18n/nl';
import { formatDuration } from '../lib/format';
import { routes } from '../router/router';

export function Exercises() {
  const [exercises, reload] = useLoad(listExercises);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Exercise | null>(null);

  const add = async (e: Event) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createExercise(name);
    setName('');
    reload();
  };

  const active = (exercises ?? []).filter((e) => !e.archived);
  const archived = (exercises ?? []).filter((e) => e.archived);
  const row = (e: Exercise) => (
    <ListRow
      key={e.id}
      label={e.name}
      detail={e.muscleGroup}
      value={formatDuration(e.defaultRestSec)}
      muted={e.archived}
      onClick={() => setEditing(e)}
    />
  );

  return (
    <Screen>
      <TopBar title="" backHref={routes.settings} />
      <h1 class="t-h1 mt-6">{t.exercises.title}</h1>

      <form class="inline-form mt-8" onSubmit={add}>
        <TextField label={t.exercises.newPlaceholder} hideLabel placeholder={t.exercises.newPlaceholder} value={name} onInput={setName} />
        <TextButton label={t.exercises.add} submit />
      </form>

      <div class="mt-8">
        {exercises && active.length === 0 ? <p class="t-body c-muted">{t.exercises.empty}</p> : active.map(row)}
      </div>

      {archived.length ? (
        <>
          <h2 class="t-label t-label-strong c-muted mt-12">{t.exercises.archived}</h2>
          <div class="mt-3">{archived.map(row)}</div>
        </>
      ) : null}

      <ExerciseEditor
        exercise={editing}
        onClose={() => setEditing(null)}
        onSave={async (e) => { await saveExercise(e); setEditing(null); reload(); }}
      />
    </Screen>
  );
}

function ExerciseEditor({ exercise, onClose, onSave }: {
  exercise: Exercise | null;
  onClose: () => void;
  onSave: (e: Exercise) => void;
}) {
  const [d, setD] = useState<Exercise | null>(exercise);
  useEffect(() => setD(exercise), [exercise]);
  return (
    <Sheet open={!!exercise} title={exercise?.name ?? ''} onClose={onClose}>
      {d ? (
        <>
          <TextField label={t.exercises.name} value={d.name} onInput={(name) => setD({ ...d, name })} />
          <TextField label={t.exercises.muscleGroup} value={d.muscleGroup ?? ''} onInput={(m) => setD({ ...d, muscleGroup: m || undefined })} />
          <Stepper
            label={t.exercises.restTarget}
            value={d.defaultRestSec}
            step={config.restStepSec}
            min={config.restStepSec}
            max={60 * 10}
            format={formatDuration}
            onChange={(v) => setD({ ...d, defaultRestSec: v })}
          />
          <div class="sheet__actions">
            <PrimaryButton label={t.train.save} onClick={() => d.name.trim() && onSave({ ...d, name: d.name.trim() })} />
            <TextButton
              label={d.archived ? t.exercises.restore : t.exercises.archive}
              muted
              onClick={() => onSave({ ...d, archived: !d.archived })}
            />
          </div>
        </>
      ) : null}
    </Sheet>
  );
}
