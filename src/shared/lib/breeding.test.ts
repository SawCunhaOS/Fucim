import { describe, expect, it } from 'vitest';
import { birthWindow, kinship } from './breeding';
import { emptyState } from './clean';
import type { Mating, Pet, Species } from './types';

const look = { fur: '#e8a55b', pat: 'liso' as const, col: '#84c8fd' };
const mating: Mating = { id: 'c', pet: 'a', macho: '', date: '2026-01-01', date2: '', price: '', st: 'sim', prev: '', parto: '', vivos: '', perd: '' };
const home = (sp: Species) => ({ ...emptyState(), pets: [{ id: 'a', name: 'A', sp, ...look }] });

describe('previsão de parto', () => {
  it.each([['cachorro', '2026-02-28', '2026-03-14'], ['gato', '2026-03-06', '2026-03-08'], ['coelho', '2026-02-01', '2026-02-01']] as const)('%s', (sp, a, b) => expect(birthWindow(home(sp), mating)).toEqual([a, b]));
  it('conta o fim do último dia de cruza', () => expect(birthWindow(home('cachorro'), { ...mating, date2: '2026-01-03' })?.[1]).toBe('2026-03-16'));
  it('a data do veterinário vale mais', () => expect(birthWindow(home('cachorro'), { ...mating, prev: '2026-03-01' })).toEqual(['2026-03-01', '2026-03-01']));
  it('sem faixa conhecida, não inventa', () => expect(birthWindow(home('ave'), mating)).toBeNull());
});
describe('parentesco', () => {
  const p = (id: string, o: Partial<Pet> = {}): Pet => ({ id, name: id, sp: 'gato', ...look, ...o });
  it('vê pai, mãe e irmãos, mesmo de fora de casa', () => {
    expect(kinship(p('a'), p('b', { mae: 'a' }))).toContain('pai ou mãe');
    expect(kinship(p('a', { pain: 'Trovão' }), p('b', { pain: 'trovao ' }))).toContain('irmãos');
    expect(kinship(p('a'), p('b'))).toBe('');
  });
});
