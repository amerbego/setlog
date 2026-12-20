/**
 * Voorbeelddata ALLEEN voor de testpagina /dev, om de schermen naast het
 * brandbook te leggen. Wordt nooit in de echte schermen gebruikt.
 */
import type { HomeData } from '../screens/Home';

export const sampleHome: Omit<HomeData, 'onStart'> = {
  date: new Date(2026, 11, 20, 9, 41),
  name: 'Amer',
  next: { name: 'Push', detail: 'Borst / Schouders / Triceps' },
  week: {
    done: 2, target: 4, volumeKg: 18240,
    rows: [
      { day: 'ma', name: 'Push', done: true },
      { day: 'wo', name: 'Pull', done: true },
      { name: 'Legs', done: false },
      { name: 'Push', done: false },
    ],
  },
  insight: { restSec: 150, reps: 2 },
};

export const sampleTrain = {
  workoutName: 'Push',
  elapsedSec: 42 * 60 + 17,
  exerciseName: 'Incline dumbbell press',
  previous: { kg: 37.5, reps: [10, 10, 9] },
  rest: { remainingSec: 87, targetSec: 150 },
  sets: [
    { kg: 37.5, reps: 10, restSec: 161 },
    { kg: 37.5, reps: 10, restSec: null, resting: true },
  ],
  targetSets: 4,
  kg: 40,
  reps: 8,
};

export const sampleStrength = {
  exercises: [{ id: 'idp', name: 'Incline dumbbell press' }, { id: 'bench', name: 'Bench press' }],
  exerciseId: 'idp',
  current: 42.5,
  change: 5,
  values: [36, 36.5, 37.5, 37, 38.5, 39, 39, 40.5, 41, 40.5, 42, 42.5],
  xLabels: ['14 sep', '2 nov', '18 dec'],
  record: { e1rm: 42.5, date: '2026-12-18T18:00:00' },
  heaviest: { kg: 40, reps: 8 },
  mostReps: { kg: 32.5, reps: 12 },
};

export const sampleInsights = {
  strength: { pct: 12.8, weeks: 8, n: 9, best: 'Incline dumbbell press' },
  week: { done: 3, target: 4 },
};

export const sampleAnalyse = {
  setCount: 612,
  filters: [
    { id: 'all', label: 'Alles' },
    { id: 'bench', label: 'Bench' },
    { id: 'squat', label: 'Squat' },
    { id: 'deadlift', label: 'Deadlift' },
  ],
  hero: { value: '−2', label: 'Reps per set bij minder dan 2:00 rust' },
  rest: {
    rows: [
      { label: '< 1:00', value: 5.4 },
      { label: '1–2 min', value: 6.6 },
      { label: '2–3 min', value: 7.5 },
      { label: '3 min +', value: 7.6 },
    ],
    best: 3,
    advice: 'Advies: minstens 2:00 rust.',
  },
  moment: { title: 'dinsdagavond', deltaPct: 4.2, days: [0.55, 1, 0.35, 0.45, 0.6, 0.25, null], bestDay: 1 },
  drop: { values: [100, 97, 91, 84] },
  outliers: [
    { title: 'Bench press · di 8 dec', detail: '5 reps, verwacht 7,6 · rust ervoor 0:52', positive: false },
    { title: 'Squat · za 12 dec', detail: '9 reps, verwacht 6,4 · rust ervoor 3:10', positive: true },
  ],
};
