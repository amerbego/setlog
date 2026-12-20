import { useState } from 'preact/hooks';
import type { Exercise } from '../db/schema';
import { t } from '../i18n/nl';
import { ListRow } from './ListRow';
import { TextButton } from './TextButton';
import { TextField } from './TextField';

type Props = {
  /** Bovenaan: oefeningen die al in de training zitten. */
  current?: { exercise: Exercise; detail?: string }[];
  /** Daaronder: alle andere (niet-gearchiveerde) oefeningen. */
  others: Exercise[];
  onPick: (exerciseId: string) => void;
  onCreate: (name: string) => void;
};

/** Lijst om een oefening te kiezen, met een veld om er een toe te voegen. */
export function ExercisePicker({ current = [], others, onPick, onCreate }: Props) {
  const [name, setName] = useState('');
  const submit = (e: Event) => {
    e.preventDefault();
    if (name.trim()) onCreate(name.trim());
    setName('');
  };
  return (
    <div class="picker">
      {current.length ? (
        <section>
          <h3 class="t-label t-label-strong c-muted picker__title">{t.train.inWorkout}</h3>
          {current.map(({ exercise, detail }) => (
            <ListRow key={exercise.id} label={exercise.name} value={detail} onClick={() => onPick(exercise.id)} />
          ))}
        </section>
      ) : null}
      <section>
        <h3 class="t-label t-label-strong c-muted picker__title">{t.train.otherExercises}</h3>
        {others.map((e) => (
          <ListRow key={e.id} label={e.name} detail={e.muscleGroup} onClick={() => onPick(e.id)} />
        ))}
        <form class="inline-form" onSubmit={submit}>
          <TextField label={t.exercises.newPlaceholder} hideLabel placeholder={t.exercises.newPlaceholder} value={name} onInput={setName} />
          <TextButton label={t.exercises.add} submit />
        </form>
      </section>
    </div>
  );
}
