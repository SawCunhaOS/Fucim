import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clean, emptyState } from './clean';
import { addBreedingExample, example } from './example';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00')); });
afterEach(() => { vi.useRealTimers(); });
const json = (x: unknown): unknown => JSON.parse(JSON.stringify(x));

describe('dados guardados e backups', () => {
  it('recusa o que não é um estado do Fucim', () => { for (const x of [null, 'oi', '{}', [], {}, { v: 2, pets: [] }, { v: 1, pets: {} }, { v: 1, pets: [], log: 'x' }]) expect(clean(x)).toBeNull(); });
  it('devolve idêntico tudo o que o app grava', () => {
    const s = example(); addBreedingExample(s);
    s.buys[0].prev = { 'fg|': { split: { frida: 1 }, nm: 'X' } }; s.setup = { dis: ['r'] }; s.hi = true; s.skip = s.bk = '2026-12-20';
    expect(clean(JSON.stringify(s))).toEqual(json(s));
    expect(clean(json(emptyState()))).toEqual(emptyState());
  });
  it('confere campo a campo: cor, data, imagem, valor e hora', () => {
    const X = '"><img src=x>';
    const s = clean({ v: 1, pets: [{ id: 'a', name: 7, sp: 'dragão', fur: 'red;x:url()', col: X, birth: '2026-99-99', j: { come: 5, outro: X } }, { id: 'a' }, { id: X }],
      foods: [{ id: 'f', left: -5, pkg: 'x' }], plan: [{ pet: 'a', food: 'f', times: '99:99, 08:00', g: 'x' }, { pet: 'zz', food: 'f' }], docs: [{ id: 'd', pet: 'a', date: '2026-01-01', img: `data:image/svg+xml,${X}` }],
      clin: [{ id: 'c', tel: 'javascript:alert(1)' }], vax: [{ id: 'v', pet: 'a', date: '2026-01-01', price: 'x', img: X }], log: [{ id: 'l', type: 'refeicao', pet: 'a', ts: 'x' }] })!;
    expect(s.pets).toHaveLength(1);
    expect(s.pets[0]).toMatchObject({ name: '7', sp: 'outro', fur: '#e8a55b', col: '#ffd45c', birth: '' });
    expect(s.pets[0].j).toMatchObject({ come: '5' }); expect(s.pets[0].j).not.toHaveProperty('outro');
    expect(s.foods[0]).toMatchObject({ left: 0, pkg: 1000 });
    expect(s.plan).toEqual([{ pet: 'a', food: 'f', times: '08:00', g: 0 }]);
    expect([s.docs, s.log, s.clin[0].tel, s.vax[0].img, s.vax[0].price]).toEqual([[], [], '(1)', '', '']);
  });
});
