import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calm, cleanBox, foodDays, giveBack, markDone, match, tasks, today, tomorrow, yesterday } from './care';
import { emptyState } from './clean';
import { freeze } from './money';
import type { State } from './types';

const at = (t: string, d = '2026-12-21') => vi.setSystemTime(new Date(`${d}T${t}:00`));
beforeEach(() => { vi.useFakeTimers(); at('08:30'); });
afterEach(() => { vi.useRealTimers(); });
const DAY = '2026-12-21', look = { fur: '#e8a55b', pat: 'liso' as const, col: '#84c8fd' };
const home = (p: Partial<State> = {}): State => ({
  ...emptyState(), pets: [{ id: 'mia', name: 'Mia', sp: 'gato', ...look }, { id: 'rex', name: 'Rex', sp: 'cachorro', ...look }],
  foods: [{ id: 'f', name: 'Ração', pkg: 3000, left: 100 }], plan: [{ pet: 'mia', food: 'f', g: 30, times: '07:30, 19:00' }], sand: { pkg: 12, left: 5, use: 3 }, ...p,
});
const key = `${DAY}|f|mia|07:30`;

describe('rotina', () => {
  it('cria uma tarefa por horário e separa atrasado de mais tarde', () => {
    at('14:00');
    expect(today(home()).map((t) => [t.time, t.late, t.later])).toEqual([['07:30', true, false], ['19:00', false, true]]);
  });
  it('horário novo só vale dali em diante; de noite, começa amanhã', () => {
    at('20:00');
    const s = home({ plan: [{ pet: 'mia', food: 'f', g: 30, times: '07:30, 19:00', desde: Date.now() }] });
    expect(today(s)).toEqual([]);
    expect(tomorrow(s, 'mia')?.time).toBe('07:30');
  });
  it('bicho arquivado some da rotina', () => { const s = home(); s.pets[0].arq = DAY; expect(tasks(s, DAY)).toEqual([]); });
  it('cuidado a cada 7 dias conta do último feito e espera até alguém fazer', () => {
    const s = home({ plan: [], care: [{ id: 'c', pet: 'rex', name: 'Banho', times: '10:00', every: 7, start: '2026-12-01' }] });
    s.log.push({ id: 'l', ts: new Date(`2026-12-15T10:00:00`).getTime(), type: 'cuidado', pet: 'rex', name: 'Banho' });
    expect(tasks(s, '2026-12-21')).toEqual([]);
    expect(tasks(s, '2026-12-22')).toHaveLength(1);
    expect(tasks(s, '2026-12-25')).toHaveLength(1);
  });
  it('de madrugada, a noite que ficou ainda aparece em Hoje e não em Ontem', () => {
    at('01:00', '2026-12-22');
    expect(today(home()).filter((t) => t.prev).map((t) => t.time)).toEqual(['19:00']);
    expect(yesterday(home()).map((t) => t.time)).toEqual(['07:30']);
  });
});

describe('marcar e desmarcar', () => {
  it('tira do estoque sem ficar negativo e devolve só o que saiu', () => {
    const s = home({ foods: [{ id: 'f', name: 'Ração', pkg: 3000, left: 10 }] });
    markDone(s, today(s)[0], Date.now());
    expect(s.foods[0].left).toBe(0);
    giveBack(s, s.log[0]);
    expect(s.foods[0].left).toBe(10);
  });
  it('o passado não muda quando a rotina, a ração ou o bicho mudam', () => {
    const s = home();
    markDone(s, today(s)[0], Date.now()); freeze(s);
    s.foods[0].name = 'Outra'; s.plan[0] = { pet: 'mia', food: 'f', g: 50, times: '12:00', desde: Date.now() }; freeze(s);
    expect(tasks(s, DAY).map((t) => [t.time, t.g])).toEqual([['07:30', 30], ['12:00', 50]]);
    expect(s.log[0].nm).toBe('Ração');
  });
  it('registro avulso cumpre a tarefa do mesmo turno, e só dele', () => {
    const s = home(), mia = (t: { pet?: string }) => t.pet === 'mia';
    expect(match(s, 'refeicao', Date.now(), mia)?.key).toBe(key);
    expect(match(s, 'refeicao', new Date(`${DAY}T15:00:00`).getTime(), mia)).toBeUndefined();
  });
  it('olhos fechados só com tudo feito e nada vencido', () => {
    const s = home();
    expect(calm(s, 'mia')).toBe(false);
    markDone(s, today(s)[0], Date.now());
    expect(calm(s, 'mia')).toBe(true);
    s.vax.push({ id: 'v', pet: 'mia', kind: 'vacina', name: 'V4', date: '2025-12-01', next: '2026-12-01' });
    expect(calm(s, 'mia')).toBe(false);
  });
});

describe('casa', () => {
  it('calcula quantos dias a ração dura', () => { expect(foodDays(home(), home().foods[0])).toBe(1); expect(foodDays(home({ plan: [] }), home().foods[0])).toBeNull(); });
  it('a troca completa gasta areia e nunca mais do que existe', () => {
    const s = home({ boxes: [{ id: 'b', name: 'Sala', pets: ['mia'], times: '08:00', every: 7 }] });
    cleanBox(s, 'b', 'troca', Date.now()); cleanBox(s, 'b', 'troca', Date.now());
    expect([s.sand.left, s.log.map((l) => l.used)]).toEqual([0, [3, 2]]);
  });
  it('limpeza avulsa cumpre a do turno', () => {
    const s = home({ boxes: [{ id: 'b', name: 'Sala', pets: [], times: '08:00', every: 7 }] });
    expect(cleanBox(s, 'b', 'limpeza', Date.now())).toContain('08:00');
    expect(today(s).find((t) => t.box)?.log).toBeTruthy();
  });
});
