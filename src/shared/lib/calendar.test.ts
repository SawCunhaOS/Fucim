import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calendarFile, eventWhen, googleLink, reminders } from './calendar';
import { example } from './example';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00')); });
afterEach(() => { vi.useRealTimers(); });

describe('agenda do celular', () => {
  it('junta os bichos do mesmo horário em um aviso', () => expect(reminders(example()).find((e) => e.id === 'comida-0730')?.title).toBe('Dar comida: Mingau e Frida'));
  it('remédio termina na data, e o que não é todo dia repete no intervalo', () => {
    const f = calendarFile(example());
    expect(f).toContain('RRULE:FREQ=DAILY;UNTIL=20261224T235900');
    expect(f).toContain('RRULE:FREQ=DAILY;INTERVAL=45');
  });
  it('só leva o que a pessoa ligou', () => { const s = example(); s.rem = { refeicao: false, areia: false, remedio: false, saude: false, dias: 7 }; expect(reminders(s).every((e) => e.id.startsWith('cuidado-'))).toBe(true); });
  it('o link do Google já leva título, hora, repetição e fim', () => {
    const all = reminders(example()), link = (id: string) => new URL(googleLink(all.find((e) => e.id.startsWith(id))!)).searchParams;
    expect(link('comida-0730').get('text')).toBe('Dar comida: Mingau e Frida');
    expect(link('comida-0730').get('dates')).toBe('20261221T073000/20261221T074500');
    expect(link('comida-0730').get('recur')).toBe('RRULE:FREQ=DAILY');
    expect(link('remedio').get('recur')).toMatch(/^RRULE:FREQ=DAILY;UNTIL=2026122[45]T\d{6}Z$/);
    expect(link('cuidado-cbanho').get('recur')).toBe('RRULE:FREQ=DAILY;INTERVAL=45');
    expect(link('dose').get('recur')).toBeNull();
    expect(eventWhen(all.find((e) => e.id === 'cuidado-cbanho-1000')!)).toBe('A cada 45 dias, às 10:00');
  });
  it('segue o formato: linhas curtas, texto protegido e ids que não mudam', () => {
    const s = example(); s.pets[0].name = 'Mia; a, "fera"\nBEGIN:VEVENT';
    const f = calendarFile(s), lines = f.split('\r\n');
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(f.match(/^BEGIN:VEVENT/gm)).toHaveLength(reminders(s).length);
    expect(f.replace(/\r\n /g, '')).toContain('Mia\\; a\\, "fera"\\nBEGIN:VEVENT');
    expect(reminders(s).map((e) => e.id)).toEqual(reminders(structuredClone(s)).map((e) => e.id));
  });
});
