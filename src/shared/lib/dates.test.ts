import { describe, expect, it } from 'vitest';
import { isDay, isoDay, parseNumber, parseTimes } from './dates';

describe('horários escritos à mão', () => {
  it.each([['8h e 20h', ['08:00', '20:00']], ['8:00', ['08:00']], ['0800', ['08:00']], ['19h, 7h30', ['07:30', '19:00']], ['8h 8:00', ['08:00']]])('%s', (a, b) => expect(parseTimes(a)).toEqual(b));
  it.each(['', '25h', 'cedo', '8h, tarde', '08:75'])('recusa "%s"', (a) => expect(parseTimes(a)).toBeNull());
});

describe('números e datas', () => {
  it.each([['3', 3], ['3,5', 3.5], ['3.5', 3.5], ['1.500', 1500], ['1.500,5', 1500.5]])('%s', (a, b) => expect(parseNumber(a)).toBe(b));
  it('vazio e texto não são número', () => { expect(parseNumber('')).toBeNaN(); expect(parseNumber('dois')).toBeNaN(); });
  it('usa o dia local, não o UTC', () => expect(isoDay(new Date(2026, 11, 21, 23, 30))).toBe('2026-12-21'));
  it('recusa data que não existe', () => { expect(isDay('2026-02-30')).toBe(false); expect(isDay('2026-02-28')).toBe(true); });
});
