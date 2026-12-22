import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyState } from './clean';
import { costReport, costSheet, forecast, freeze, splitOf, stock } from './money';
import type { State } from './types';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00')); });
afterEach(() => { vi.useRealTimers(); });
const look = { fur: '#e8a55b', pat: 'liso' as const, col: '#84c8fd' };
const buy = { desc: '', kg: 3, pet: '', date: '2026-12-10' };
const home = (): State => ({
  ...emptyState(), pets: [{ id: 'a', name: 'Ana', sp: 'gato', ...look }, { id: 'b', name: 'Bob', sp: 'gato', ...look }, { id: 'c', name: 'Cão', sp: 'cachorro', ...look }],
  foods: [{ id: 'f', name: 'Ração', pkg: 3000, left: 3000 }], plan: [{ pet: 'a', food: 'f', g: 30, times: '08:00' }, { pet: 'b', food: 'f', g: 10, times: '08:00' }], boxes: [{ id: 'x', name: 'Sala', pets: ['a', 'b'], times: '08:00', every: 7 }],
});

describe('divisão dos gastos', () => {
  it('ração pelo que cada um come, areia por quem usa, resto por igual', () => {
    const s = home();
    expect(splitOf(s, { item: 'f' })).toEqual({ a: 0.75, b: 0.25 });
    expect(splitOf(s, { item: 'areia' })).toEqual({ a: 0.5, b: 0.5 });
    expect(Object.values(splitOf(s, { item: 'outro' }))).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });
  it('fica gravada na compra: mudar a rotina ou apagar a ração não muda o que passou', () => {
    const s = home();
    s.buys.push({ id: '1', item: 'f', price: 100, ...buy }); freeze(s);
    const before = costReport(s, 'a', '12').total;
    s.plan[0].g = 1; s.foods = []; freeze(s);
    expect(costReport(s, 'a', '12').total).toBe(before);
    expect(s.buys[0].nm).toBe('Ração');
  });
  it('a soma dos bichos é o total da casa', () => {
    const s = home();
    s.buys.push({ id: '1', item: 'f', price: 99.9, ...buy }, { id: '2', item: 'areia', price: 46, ...buy }, { id: '3', item: 'outro', price: 10, ...buy }); freeze(s);
    const r = costReport(s, 'all', '12');
    expect(r.rows.reduce((a, x) => a + x.t, 0)).toBeCloseTo(r.total, 6);
    expect(r.rest()).toBeCloseTo(0, 6);
  });
});
it('compra entra e sai do estoque, sem ficar negativo', () => {
  const s = home();
  stock(s, { item: 'f', kg: 2 }, 1); expect(s.foods[0]).toMatchObject({ left: 5000, pkg: 5000 });
  stock(s, { item: 'f', kg: 9 }, -1); expect(s.foods[0].left).toBe(0);
  stock(s, { item: 'areia', kg: 4 }, 1); expect(s.sand).toMatchObject({ left: 4 }); expect(s.sand.off).toBeUndefined();
});
it('previsão usa o último preço pago', () => {
  const s = home(); s.foods[0].left = 400; s.buys.push({ id: '1', item: 'f', price: 80, ...buy }); freeze(s);
  expect(forecast(s, 'all')[0]).toMatchObject({ name: 'Ração', price: 80, days: 10 });
});
it('a planilha não aceita fórmula escondida em um nome', () => {
  const s = home(); s.buys.push({ id: '1', item: 'outro', price: 5, ...buy, desc: '=1+1' }); freeze(s);
  expect(costSheet(s, 'all', '12')[1][1]).toBe("'=1+1");
});
