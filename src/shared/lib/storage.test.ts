import { describe, expect, it } from 'vitest';
import { clean } from './storage';

describe('dados guardados', () => {
  it('recusa o que não é um estado do Fucim', () => { for (const x of [null, 'oi', [], {}, { v: 2, pets: [] }]) expect(clean(x)).toBeNull(); });

  it('limpa campo a campo e descarta registros sem bicho', () => {
    const s = clean({ v: 1, pets: [{ id: 'a', name: 7, species: 'dragão', fur: 'red;x:url()', birth: '2026-99-99' }],
      foods: [{ id: 'f', left: -5 }], plans: [{ pet: 'a', food: 'f', times: ['99:99'] }, { pet: 'x', times: ['08:00'] }], meals: [{ pet: 'a', key: 'x' }, { pet: 'zz', key: '2026-12-21|zz|08:00' }] })!;
    expect(s.pets[0]).toMatchObject({ name: 'Sem nome', species: 'outro', fur: '#e8a55b', birth: '' });
    expect(s.foods[0].left).toBe(0);
    expect([s.plans, s.meals]).toEqual([[], []]);
  });
});
