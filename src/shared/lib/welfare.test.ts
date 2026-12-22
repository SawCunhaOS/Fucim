import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { example } from './example';
import { CAST_REASON, TICKS, freedoms, showCast } from './welfare';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00')); });
afterEach(() => { vi.useRealTimers(); });

describe('bem-estar', () => {
  it('mostra o que já está anotado', () => {
    const s = example(), p = s.pets.find((x) => x.id === 'pacoca')!, all = freedoms(s, p), fact = (t: string) => all.flatMap((x) => x.facts).find((x) => x.title === t)!;
    expect(all).toHaveLength(5); expect(fact('Passeio')).toMatchObject({ ok: true, f: ['rotina', 'cpasseio'] }); expect(fact('Água')).toMatchObject({ ok: false });
    expect(freedoms(s, s.pets.find((x) => x.id === 'frida')!).flatMap((x) => x.facts).find((x) => x.late)?.f?.[1]).toMatch(/^v:/);
  });
  it('toda opção de marcar é aceita na leitura dos dados', () => { const s = example(); for (const sp of ['gato', 'cachorro', 'coelho', 'ave', 'outro'] as const) freedoms(s, { ...s.pets[0], sp }).flatMap((x) => x.ticks).forEach((t) => expect(TICKS).toContain(t.k)); });
});
it('convite à castração só para quem pode aproveitar', () => {
  const s = example(), p = { ...s.pets[0], cast: 'Não' };
  expect(showCast(s, p)).toBe(true); expect(showCast(s, { ...p, cast: '' })).toBe(true);
  for (const x of [{ cast: 'Sim' }, { rep: '1' }, { nc: '1' }, { arq: '2026-12-01' }, { sp: 'ave' as const }]) expect(showCast(s, { ...p, ...x })).toBe(false);
  s.visits.push({ id: 'z', pet: p.id, date: '2026-12-30', kind: 'Consulta', reason: CAST_REASON, done: false, cost: '', extra: '' }); expect(showCast(s, p)).toBe(false);
});
