/**
 * Voorbeelddata ALLEEN voor de testpagina /dev, om de componenten
 * naast het ontwerp te leggen. Wordt nooit in de echte schermen gebruikt.
 */
import type { WeekDay } from '../components/WeekDots';

export const sampleWeek: WeekDay[] = [
  { trained: true }, { trained: false }, { trained: true }, { trained: false },
  { trained: true }, { trained: false }, { trained: false, today: true },
];

export const sampleHome = {
  date: new Date(2026, 11, 20),
  next: { name: 'Push day', exercises: 5, minutes: 55 },
  weekVolumeKg: 18240,
  week: sampleWeek,
  insight: { restSec: 150, reps: 2 },
};

export const sampleTrain = {
  workoutName: 'Push day',
  elapsedSec: 42 * 60 + 17,
  exerciseName: 'Bench press',
  previous: { kg: 80, reps: [8, 8, 7, 6] },
  rest: { remainingSec: 108, targetSec: 150 },
  sets: [
    { kg: 82.5, reps: 8, restSec: 161 },
    { kg: 82.5, reps: 8, restSec: 82 },
    { kg: 82.5, reps: 6, restSec: null, current: true },
  ],
  kg: 82.5,
  reps: 7,
};

export const sampleProgress = {
  exerciseName: 'Bench press',
  e1rm: 101.5,
  e1rmDelta: 7.5,
  series: [88, 89, 91, 90, 93, 94, 94, 97, 98, 97.5, 100.5, 101.5],
  heaviest: { kg: 85, reps: 5 },
  mostReps: { kg: 70, reps: 12 },
  weeklyVolumeKg: [15200, 16600, 14800, 17100, 17600, 15900, 17800, 18240],
};

export const sampleAnalyse = {
  setCount: 612,
  filters: [
    { id: 'all', label: 'Alles' },
    { id: 'bench', label: 'Bench' },
    { id: 'squat', label: 'Squat' },
    { id: 'deadlift', label: 'Deadlift' },
  ],
  hero: { value: -2, restSec: 120 },
  restBars: [
    { label: '< 1:00', value: 5.4 },
    { label: '1–2 min', value: 6.6 },
    { label: '2–3 min', value: 7.5 },
    { label: '3 min +', value: 7.6 },
  ],
  bestRestIndex: 2,
  bestMoment: { label: 'Dinsdagavond', deltaPct: 4, days: [0.55, 1, 0.35, 0.45, 0.6, 0.25, null], bestDay: 1 },
  drop: [100, 97, 91, 84],
};
