import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { today } from '@/shared/lib/care';
import { emptyState } from '@/shared/lib/clean';
import { addBreedingExample, example } from '@/shared/lib/example';
import type { State } from '@/shared/lib/types';
import { FORMS, missing } from './index';
import { initial, parse } from './parse';
import type { Values } from './types';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:30:00')); });
afterEach(() => { vi.useRealTimers(); });
/** Fills and saves a form the way the sheet does. */
function send(s: State, k: string, a: string, typed: Values = {}, here = '') {
  const def = FORMS[k](s, a, here), raw = { ...Object.fromEntries(def.fields.map((f) => [f.id, initial(f)])), ...typed }, { values, errors } = parse(def, raw);
  return Object.keys(errors).length ? { errors } : { result: def.save(values) };
}

describe('o que a pessoa escreve', () => {
  it.each([['89,90', 89.9], ['R$ 1.250,00', 1250], ['1.250', 1250], ['89.9', 89.9]])('valor %s', (a, b) => { const s = example(); send(s, 'compra', 'outro', { desc: 'X', price: a }); expect(s.buys.at(-1)?.price).toBe(b); });
  it('valor errado e campo vazio são explicados', () => expect(send(example(), 'compra', 'outro', { price: 'oito' }).errors).toEqual({ price: 'Escreva o valor assim: 89,90.' }));
  it('peso com ponto é ambíguo: pergunta em vez de adivinhar', () => { expect(send(example(), 'peso', 'frida', { kg: '1.210' }).errors?.kg).toContain('1,210'); const s = example(); send(s, 'peso', 'frida', { kg: '3,95' }); expect(s.w.at(-1)).toMatchObject({ pet: 'frida', kg: 3.95 }); });
  it('nada no futuro', () => expect(send(example(), 'peso', 'frida', { kg: '4', date: '2026-12-22' }).errors).toHaveProperty('date'));
});

describe('corrigir um registro', () => {
  const marked = () => { const s = example(), t = today(s).find((x) => x.pet === 'mingau' && !x.log && x.type === 'refeicao')!; send(s, 'refeicao', '', { pet: 'mingau', food: 'fg', g: '30', quando: `2026-12-21T${t.time}` }); return s; };
  it('salvar sem mexer não muda nada', () => { const s = marked(), before = structuredClone(s); s.log.forEach((l) => send(s, 'marca', l.id)); expect(s.foods).toEqual(before.foods); expect(s.log.map((l) => l.key)).toEqual(before.log.map((l) => l.key)); });
  it('mudar a quantidade acerta o estoque', () => { const s = marked(), l = s.log.at(-1)!, left = s.foods[0].left; send(s, 'marca', l.id, { g: '10' }); expect(s.foods[0].left).toBe(left + 20); });
});

it('trocar para quem foi a compra e voltar recupera a divisão original', () => {
  const s = example(), b = s.buys[0], split = b.split;
  send(s, 'compra', `b:${b.id}`, { pet: 'frida' }); expect(s.buys[0].split).toBeUndefined();
  send(s, 'compra', `b:${b.id}`, { pet: '' }); expect(s.buys[0].split).toEqual(split);
});
it('retorno marcado acompanha a ida que o criou', () => {
  const s = example(), n = s.visits.length;
  send(s, 'consulta', 'd:frida', { reason: 'Otite', ret: '2027-01-10' });
  const v = s.visits[n]; expect(s.visits.at(-1)).toMatchObject({ kind: 'Retorno', date: '2027-01-10', done: false });
  send(s, 'consulta', v.id, { ret: '2027-01-12' }); expect(s.visits.at(-1)?.date).toBe('2027-01-12');
  send(s, 'consulta', v.id, { ret: '' }); expect(s.visits).toHaveLength(n + 1);
});
it('ração nova já com o preço, sem contar duas vezes no estoque', () => {
  const s = example(); s.pets.push({ ...s.pets[0], id: 'novo' });
  send(s, 'plano', 'novo', { food: 'nova', rn: 'Filhote', rk: '3', rp: '50', g: '20' });
  expect(s.foods.at(-1)).toMatchObject({ name: 'Filhote', left: 3000 }); expect(s.buys.at(-1)).toMatchObject({ price: 50, stk: false });
});
it('filhote que fica vira bicho da casa com mãe, nascimento e pesos', () => {
  const s = example(); addBreedingExample(s);
  const c = s.cruz[1];
  send(s, 'parto', c.id, { vivos: '2' }); const f = s.fil.at(-1)!;
  send(s, 'pesof', c.id, { [`g${f.id}`]: '310' }); send(s, 'filhote', f.id, { name: 'Pudim', dest: 'casa' });
  const p = s.pets.at(-1)!; expect(p).toMatchObject({ name: 'Pudim', mae: 'amora', birth: '2026-12-21' }); expect(s.w.at(-1)).toMatchObject({ pet: p.id, kg: 0.31 });
});
it('restaurar troca tudo; texto qualquer é recusado', () => {
  const s = emptyState(); expect(send(s, 'restaurar', '', { txt: 'oi' }).errors).toHaveProperty('txt');
  send(s, 'restaurar', '', { txt: JSON.stringify(example()) }); expect(s.pets).toHaveLength(3); expect(s.setup).toBeUndefined();
});
it('pede primeiro o cadastro que falta', () => { const s = emptyState(); expect(missing(s, 'refeicao', FORMS.refeicao(s, '', ''))?.form).toBe('pet'); });
it('todo formulário abre no exemplo e no app vazio', () => {
  for (const s of [example(), emptyState()]) for (const k of Object.keys(FORMS)) if (s.pets.length || !['plano', 'jeito'].includes(k)) expect(() => FORMS[k](s, s.pets[0]?.id ?? '', '')).not.toThrow();
});
