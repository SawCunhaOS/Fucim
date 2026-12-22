import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { today } from '@/shared/lib/care';
import { DISEASES } from '@/shared/lib/diseases';
import { vetReport } from '@/shared/lib/report';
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

describe('remédio', () => {
  const base = { pet: 'frida', name: 'Xarope', times: '8h', start: '2026-12-21' };
  it('junta quantidade e unidade no mesmo texto de sempre', () => {
    const s = example(); send(s, 'remedio', '', { ...base, un: 'ml', qt: '2.5', obs: 'dar com comida' });
    expect(s.meds.at(-1)).toMatchObject({ dose: '2,5 ml', obs: 'dar com comida' }); expect(s.meds.at(-1)).not.toHaveProperty('un');
    expect(today(s).find((t) => t.name === 'Xarope')).toBeUndefined(); // 8h already passed when it was created
  });
  it('explica o que falta, sem adivinhar a dose', () => {
    const e = (v: Values) => Object.keys(send(example(), 'remedio', '', { ...base, ...v }).errors ?? {});
    expect([e({}), e({ un: 'ml' }), e({ un: 'ml', qt: '1.500' }), e({ un: 'livre' })]).toEqual([['un'], ['qt'], ['qt'], ['dose']]);
  });
  it('remédio antigo abre e salva sem mudar', () => {
    for (const dose of ['Como na receita', '1 comprimido', '2.5ml', 'meio']) { const s = example(); s.meds[0].dose = dose; const before = structuredClone(s.meds[0]); send(s, 'remedio', s.meds[0].id); expect(s.meds[0]).toEqual({ ...before, obs: '' }); }
  });
  it('rascunho antigo, só com o texto, continua valendo', () => { const s = example(); send(s, 'remedio', '', { ...base, dose: '1 colher' }); expect(s.meds.at(-1)?.dose).toBe('1 colher'); });
});
describe('antiparasitário com repetição', () => {
  const follow = (a: string, id: string, v: Record<string, string>) => { const def = FORMS.vacina(example(), a, ''), out: Record<string, unknown> = {}; def.follow!(id, (k) => v[k] ?? '', (k, x) => { out[k] = x; }); return out; };
  it('preenche a próxima data', () => { expect(follow('p:frida', 'cada', { cada: '40', date: '2026-12-21', kind: 'antipulga' })).toEqual({ next: '2027-01-30' }); expect(follow('p:frida', 'cada', { cada: '1,5', date: '2026-12-21', kind: 'antipulga' })).toEqual({}); });
  it('data escrita à mão vale mais', () => expect(follow('p:frida', 'next', { cada: '40', next: '2027-02-01' })).toEqual({ cada: '' }));
  it('a dose seguinte já vem com a repetição', () => {
    const s = example(); send(s, 'vacina', 'p:frida:antipulga', { name: 'Coleira', cada: '90', next: '2027-03-21' }); const v = s.vax.at(-1)!; expect(v.cada).toBe(90);
    send(s, 'vacina', `v:${v.id}`); expect(s.vax.at(-1)).toMatchObject({ name: 'Coleira', cada: 90, next: '2027-03-21' });
  });
  it('dose antiga salva sem ganhar campo novo', () => { const s = example(), v = structuredClone(s.vax[0]); send(s, 'vacina', `e:${v.id}`); expect(s.vax[0]).not.toHaveProperty('cada'); expect(s.vax[0].next).toBe(v.next); });
});

it('peso de passarinho sai em gramas', () => { const s = example(); send(s, 'peso', 'frida', { kg: '0,086' }); expect(vetReport(s, s.pets.find((p) => p.id === 'frida')!).sections.find((x) => x.title === 'Peso')!.rows[0][1]).toBe('86 g'); });
describe('doença marcada', () => {
  const key = (cura: string) => DISEASES.find((d) => d.sp.includes('cachorro') && d.cura === cura && d.trata)!;
  const report = (s: State) => vetReport(s, s.pets.find((p) => p.id === 'pacoca')!), rows = (s: State) => report(s).ills;
  it('sai no relatório com o nome técnico e a situação', () => {
    const s = example(), d = key('pode'); expect(rows(s)).toEqual([]);
    send(s, 'doenca', `p:pacoca:${d.k}`, { st: 'sim', tr: 'curado', date: '2026-11-01', fim: '2026-12-01', note: 'Voltou a comer' });
    expect(rows(s)).toEqual([[d.tec, 'Diagnóstico confirmado', 'Tratamento concluído, cura relatada', 'Início: 1 nov 2026, Cura: 1 dez 2026', 'Voltou a comer']]);
  });
  it('sem cura: não oferece "curado" e aparece primeiro', () => {
    const s = example(), d = key('nao'), opts = FORMS.doenca(s, `p:pacoca:${d.k}`, '').fields.find((f) => f.id === 'tr')!.pairs.map(([k]) => k);
    expect(opts).toEqual(['', 'sem', 'tratando', 'controlada']);
    send(s, 'doenca', `p:pacoca:${key('pode').k}`); send(s, 'doenca', `p:pacoca:${d.k}`, { st: 'sim', tr: 'tratando' });
    expect(rows(s)[0].slice(0, 3)).toEqual([d.tec, 'Diagnóstico confirmado, sem cura conhecida', 'Em tratamento de controle']); expect(report(s).id).toContainEqual(['Doença sem cura', d.tec]);
    expect(send(s, 'doenca', 'p:pacoca', { name: 'Outra', st: 'sim', cura: 'nao', tr: 'curado' }).errors).toHaveProperty('tr');
  });
  it('suspeita e não confirmada nunca guardam tratamento', () => {
    const s = example(); send(s, 'doenca', 'p:frida', { name: 'Asma', st: 'sim', tr: 'tratando' }); const id = s.ills[0].id;
    for (const st of ['suspeita', 'nao']) { send(s, 'doenca', `e:${id}`, { st }); expect(s.ills[0]).toMatchObject({ k: '', name: 'Asma', tec: 'Asma', st, tr: '', fim: '' }); }
  });
});
