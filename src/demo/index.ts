import { getDb, useDemoDatabase } from '../db/schema';
import { notifyDataChanged } from '../db/repo';
import { getPrefs, setPrefs } from '../lib/prefs';
import { generateDemo } from './generate';

/** Bij het starten: de juiste database kiezen (en de demo vullen als die leeg is). */
export async function initDemoMode(): Promise<void> {
  const on = getPrefs().demo;
  useDemoDatabase(on);
  if (on) await fillDemo();
}

/** Demo aan: aparte database vullen (als die leeg is). Uit: terug naar echte data. */
export async function setDemoMode(on: boolean): Promise<void> {
  setPrefs({ demo: on });
  useDemoDatabase(on);
  if (on) await fillDemo();
  notifyDataChanged();
}

async function fillDemo(): Promise<void> {
  {
    const db = await getDb();
    if ((await db.count('sessions')) === 0) {
      const d = generateDemo(new Date());
      const tx = db.transaction(['exercises', 'templates', 'sessions', 'sets'], 'readwrite');
      for (const e of d.exercises) await tx.objectStore('exercises').put(e);
      for (const t of d.templates) await tx.objectStore('templates').put(t);
      for (const s of d.sessions) await tx.objectStore('sessions').put(s);
      for (const s of d.sets) await tx.objectStore('sets').put(s);
      await tx.done;
    }
  }
}
