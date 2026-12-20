import { describe, expect, it } from 'vitest';
import {
  formatDecimal, formatDuration, formatInt, formatKg, formatSetIndex,
  formatShortDate, formatSigned, formatTons, weekdayIndex,
} from './format';

describe('format', () => {
  it('kg met komma', () => {
    expect(formatKg(82.5)).toBe('82,5');
    expect(formatKg(80)).toBe('80');
    expect(formatKg(101.5)).toBe('101,5');
  });
  it('decimaal altijd één cijfer', () => {
    expect(formatDecimal(6.6)).toBe('6,6');
    expect(formatDecimal(7)).toBe('7,0');
  });
  it('duizendtallen met punt', () => {
    expect(formatInt(18240)).toBe('18.240');
    expect(formatInt(1824)).toBe('1.824');
    expect(formatInt(612)).toBe('612');
  });
  it('duur als m:ss', () => {
    expect(formatDuration(108)).toBe('1:48');
    expect(formatDuration(150)).toBe('2:30');
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(2537)).toBe('42:17');
    expect(formatDuration(3725)).toBe('1:02:05');
    expect(formatDuration(-3)).toBe('0:00');
  });
  it('setnummer met voorloopnul', () => {
    expect(formatSetIndex(1)).toBe('01');
    expect(formatSetIndex(12)).toBe('12');
  });
  it('verschil met teken', () => {
    expect(formatSigned(7.5)).toBe('+7,5');
    expect(formatSigned(-2)).toBe('−2');
    expect(formatSigned(4, '%')).toBe('+4%');
    expect(formatSigned(0)).toBe('0');
  });
  it('ton', () => {
    expect(formatTons(18240)).toBe('18,2');
  });
  it('korte datum en weekdag', () => {
    const d = new Date(2026, 11, 20); // zondag
    expect(formatShortDate(d)).toBe('zo 20 dec');
    expect(weekdayIndex(d)).toBe(6);
    expect(weekdayIndex(new Date(2026, 11, 14))).toBe(0);
  });
});
