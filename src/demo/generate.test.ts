import { describe, expect, it } from 'vitest';
import { restAnalysis, restInsight, timeAnalysis, dropPerSet } from '../logic/analytics';
import { strengthTrend } from '../logic/progress';
import { generateDemo } from './generate';

describe('demo-data', () => {
  const now = new Date('2026-12-20T12:00:00');
  const d = generateDemo(now);
  it('is groot genoeg en ligt in het verleden', () => {
    expect(d.sessions.length).toBeGreaterThan(40);
    expect(d.sessions.every((s) => Date.parse(s.startedAt) < now.getTime())).toBe(true);
    expect(d.sets.every((s) => s.kg > 0 && s.reps > 0)).toBe(true);
  });
  it('geeft zinnige conclusies', () => {
    const input = { sessions: d.sessions, sets: d.sets };
    const rest = restAnalysis(input);
    expect(rest.enough).toBe(true);
    expect(rest.best).toBeGreaterThanOrEqual(2); // lange rust is beter
    expect(restInsight(input)).not.toBeNull();
    const time = timeAnalysis(input);
    expect(time.bestDay?.key).toBe('1'); // dinsdag
    expect(dropPerSet(input).enough).toBe(true);
    expect(strengthTrend(d.sessions, d.sets, d.exercises, 8, now)!.avgPct).toBeGreaterThan(0);
  });
});
