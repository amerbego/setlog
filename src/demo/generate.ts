/**
 * Voorbeelddata voor de demo-modus (Profiel → Demo-data). Komt alleen in
 * de aparte demo-database; echte data wordt nooit aangeraakt.
 * Deterministisch (vaste seed), met echte patronen zodat de analyse iets
 * vindt: korte rust kost reps, dinsdagavond is sterk, gewichten stijgen.
 */
import { config } from '../config';
import type { Exercise, Session, SetEntry, Template } from '../db/schema';

type Plan = { name: string; muscle: string; startKg: number; incKg: number; reps: number };

const PLANS: Record<string, Plan[]> = {
  Push: [
    { name: 'Bench press', muscle: 'Borst', startKg: 70, incKg: 2.5, reps: 8 },
    { name: 'Overhead press', muscle: 'Schouders', startKg: 40, incKg: 1.25, reps: 8 },
    { name: 'Incline dumbbell press', muscle: 'Borst', startKg: 26, incKg: 1, reps: 10 },
    { name: 'Triceps pushdown', muscle: 'Triceps', startKg: 25, incKg: 1.25, reps: 12 },
  ],
  Pull: [
    { name: 'Deadlift', muscle: 'Rug', startKg: 110, incKg: 5, reps: 5 },
    { name: 'Lat pulldown', muscle: 'Rug', startKg: 55, incKg: 2.5, reps: 10 },
    { name: 'Barbell row', muscle: 'Rug', startKg: 60, incKg: 2.5, reps: 8 },
    { name: 'Biceps curl', muscle: 'Biceps', startKg: 12, incKg: 0.5, reps: 12 },
  ],
  Legs: [
    { name: 'Squat', muscle: 'Benen', startKg: 90, incKg: 2.5, reps: 6 },
    { name: 'Romanian deadlift', muscle: 'Hamstrings', startKg: 70, incKg: 2.5, reps: 8 },
    { name: 'Leg press', muscle: 'Benen', startKg: 140, incKg: 5, reps: 10 },
    { name: 'Calf raise', muscle: 'Kuiten', startKg: 60, incKg: 2.5, reps: 12 },
  ],
};

/** Kleine voorspelbare random (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let idn = 0;
const id = (p: string) => `demo-${p}-${(++idn).toString(36)}`;

export type DemoData = { exercises: Exercise[]; templates: Template[]; sessions: Session[]; sets: SetEntry[] };

/** Trainingsdagen (ma avond, di avond, do ochtend, za ochtend); het schema rouleert. */
const SCHEDULE: { day: number; hour: number }[] = [
  { day: 0, hour: 18 },
  { day: 1, hour: 19 },
  { day: 3, hour: 7 },
  { day: 5, hour: 10 },
];
const ROTATION = ['Push', 'Pull', 'Legs'];

export function generateDemo(now: Date, weeks = 16): DemoData {
  idn = 0;
  const rand = rng(42);
  const exercises: Exercise[] = [];
  const exId = new Map<string, string>();
  for (const plans of Object.values(PLANS)) {
    for (const p of plans) {
      if (exId.has(p.name)) continue;
      const e: Exercise = { id: id('ex'), name: p.name, muscleGroup: p.muscle, defaultRestSec: config.defaultRestSec, archived: false };
      exercises.push(e);
      exId.set(p.name, e.id);
    }
  }
  const templates: Template[] = Object.entries(PLANS).map(([name, plans], order) => ({
    id: id('tpl'), name, order,
    items: plans.map((p) => ({ exerciseId: exId.get(p.name)!, targetSets: 3, targetReps: p.reps })),
  }));
  const tplByName = new Map(templates.map((t) => [t.name, t]));

  const sessions: Session[] = [];
  const sets: SetEntry[] = [];
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  let next = 0;
  for (let w = weeks - 1; w >= 0; w--) {
    for (const slot of SCHEDULE) {
      const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * w + slot.day, slot.hour, Math.floor(rand() * 40));
      if (start.getTime() > now.getTime() - 3600_000) continue;
      if (rand() < 0.12) continue; // af en toe een training overgeslagen
      const tplName = ROTATION[next++ % ROTATION.length];
      const tpl = tplByName.get(tplName)!;
      const session: Session = { id: id('s'), templateId: tpl.id, name: tpl.name, startedAt: start.toISOString(), source: 'app' };
      // Dinsdagavond: iets sterker. Ochtend: iets zwakker.
      const dayBoost = slot.day === 1 ? 1 : slot.hour < 9 ? -1 : 0;
      const progress = (weeks - 1 - w) / 2; // elke 2 weken een stap
      let t = start.getTime();
      for (const p of PLANS[tplName]) {
        const kg = Math.round((p.startKg + Math.floor(progress) * p.incKg) / 1.25) * 1.25;
        const nSets = 3 + (rand() < 0.35 ? 1 : 0);
        let reps = Math.round(p.reps + dayBoost + (rand() - 0.4));
        for (let k = 1; k <= nSets; k++) {
          t += 40_000;
          // Rust: meestal 1:30–3:00, soms kort.
          const rest = k < nSets ? Math.round(rand() < 0.3 ? 45 + rand() * 60 : 100 + rand() * 120) : undefined;
          const entry: SetEntry = {
            id: id('set'), sessionId: session.id, exerciseId: exId.get(p.name)!, order: k,
            kg, reps: Math.max(1, reps), completedAt: new Date(t).toISOString(), restAfterSec: rest,
          };
          sets.push(entry);
          if (rest != null) {
            t += rest * 1000;
            // Volgende set: korte rust kost reps, lange rust bijna niets.
            const loss = rest < 60 ? 2.2 : rest < 120 ? 1.3 : rest < 180 ? 0.5 : 0.3;
            reps = Math.round(reps - loss + (rand() - 0.5) * 0.8);
          }
        }
        t += 90_000;
      }
      session.endedAt = new Date(t).toISOString();
      sessions.push(session);
    }
  }
  return { exercises, templates, sessions, sets };
}
