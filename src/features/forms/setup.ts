import { active, pet as petOf } from '@/shared/lib/care';
import { clean } from '@/shared/lib/clean';
import { FREE, QUICK, UNIT_HINTS, UNIT_OPTIONS, amountText, doseText, readDose } from '@/shared/lib/dose';
import { PLAY, WATER } from '@/shared/lib/welfare';
import { ago } from '@/shared/lib/dates';
import { isExample } from '@/shared/lib/example';
import { by, gen, has, of, pl, uid } from '@/shared/lib/text';
import { CARD, FUR, JEITO, SPECIES, type Amount, type Coat, type Species, type State } from '@/shared/lib/types';
import { CARES, FROM_NOW, SUGGESTED, after, later, petOptions, whoField } from './common';
import { field, form, type FormBuilder } from './types';

export const nextColor = (s: State) => CARD.find((c) => !active(s).some((p) => p.col === c)) ?? CARD[s.pets.length % CARD.length];
const badPhone = (t: string) => !!t && t.replace(/\D/g, '').length < 8;
const SHORT_PHONE = 'Confira o telefone: faltam números.';

const pet: FormBuilder = (s, a) => {
  const x = petOf(s, a);
  interface V { name: string; sp: Species; sex: string; birth: string; al: string; cli: string; cn: string; ct: string; fur: string; pat: Coat; col: string; breed: string; cast: string; rep: string; chip: string; rg: string }
  return form<V>({
    title: x ? `Editar ${x.name}` : 'Novo bicho', editing: !!x, more: ['breed', 'chip', 'rg'], full: true,
    groups: [['Quem é', ['name', 'sp', 'sex', 'birth']], [`Como ${gen(x, 'ela', 'ele', 'ele')} é`, ['fur', 'pat', 'col']], ['Saúde', ['al', 'cast', 'rep', 'cli', 'cn', 'ct']]],
    fields: [field('name', 'Nome', 'text', x?.name), field('sp', 'Espécie', 'species', x?.sp ?? 'gato', Object.entries(SPECIES)), field('sex', 'Sexo', 'pick', x?.sex ?? '', [['', 'Não informado'], ['Fêmea', 'Fêmea'], ['Macho', 'Macho']]),
      field('birth', 'Nascimento', 'date?', x?.birth, undefined, 'pode ser aproximado'), field('al', 'Alergias', 'text?', x?.al),
      field('cli', 'Clínica', 'sel', by(s.clin, x?.cli)?.id ?? (!x && s.clin.length === 1 ? s.clin[0].id : ''), [['', 'Não informada'], ...s.clin.map((c): [string, string] => [c.id, c.name]), ['nova', 'Outra clínica']]),
      field('cn', 'Nome da clínica', 'text?'), field('ct', 'Telefone da clínica', 'tel?', '', undefined, 'com DDD'),
      field('fur', 'Cor do pelo', 'color', x?.fur ?? FUR[0], FUR), field('pat', 'Desenho do pelo', 'pick', x?.pat ?? 'liso', [['liso', 'Liso'], ['tigrado', 'Tigrado'], ['branco', 'Com branco no rosto']]), field('col', 'Cor do cartão', 'color', x?.col ?? nextColor(s), CARD),
      field('breed', 'Raça', 'text?', x?.breed), field('cast', 'Já foi castrado?', 'pick', x?.cast ?? '', [['', 'Não sei'], ['Sim', 'Sim'], ['Não', 'Ainda não']]), field('rep', 'Cruzamento', 'pick', x?.rep ?? '', [['', 'Não acompanhar'], ['1', 'Acompanhar cio e filhotes']]),
      field('chip', 'Microchip', 'text?', x?.chip, undefined, 'número do chip na pele, se tiver'), field('rg', 'RG Animal', 'text?', x?.rg, undefined, 'número do SinPatinhas, cadastro gratuito do governo')],
    show: (get) => ({ cn: get('cli') === 'nova', ct: get('cli') === 'nova', rep: get('cast') !== 'Sim' }),
    check: (v) => (later(v.birth) ? ['birth', 'Não pode ser no futuro.'] : v.cli === 'nova' && !v.cn ? ['cn', 'Diga o nome da clínica.'] : v.cli === 'nova' && badPhone(v.ct) && ['ct', SHORT_PHONE]),
    save({ cn, ct, ...v }) {
      if (v.cli === 'nova') { v.cli = uid(); s.clin.push({ id: v.cli, name: cn, tel: ct, vet: '', end: '', h: '' }); }
      if (v.cast === 'Sim') v.rep = '';
      if (x) { Object.assign(x, v); return `Dados de ${v.name} salvos`; }
      const id = uid();
      s.pets.push({ id, ...v });
      if (!isExample(s)) s.setup ??= { dis: [] };
      return { msg: `${v.name} entrou na casa`, go: { form: 'plano', a: id } };
    },
  });
};

const plano: FormBuilder = (s, a) => {
  const x = s.plan.find((p) => p.pet === a);
  return form<{ food: string; rn: string; rk: Amount; rp: Amount; g: number; times: string }>({
    title: `Comida ${of(petOf(s, a))}`, skip: !x, editing: !!x, hint: x ? FROM_NOW : 'Com os horários, o app mostra em Hoje o que falta e avisa quando a ração está acabando.',
    fields: [field('food', 'Ração', 'sel', by(s.foods, x?.food)?.id ?? s.foods[0]?.id ?? 'nova', [...s.foods.map((f): [string, string] => [f.id, f.name]), ['nova', 'Outra ração']]), field('rn', 'Nome da ração', 'text?', '', undefined, 'como está no pacote'), field('rk', 'Tamanho do pacote (kg)', 'num?', '', undefined, 'para avisar quando estiver acabando'),
      field('rp', 'Valor pago (R$)', 'money?'), field('g', 'Quanto come por refeição (gramas)', 'num', x?.g), field('times', 'Horários', 'times', x?.times ?? '07:30, 19:00', undefined, 'ex.: 8h e 20h')],
    show: (get) => { const n = get('food') === 'nova'; return { rn: n, rk: n, rp: n }; },
    check: (v) => v.food === 'nova' && (!v.rn ? ['rn', 'Diga o nome da ração.'] : !v.rk && ['rk', 'Informe o peso do pacote.']),
    save(v) {
      let food = v.food;
      if (food === 'nova') {
        food = uid();
        const kg = v.rk as number;
        s.foods.push({ id: food, name: v.rn, pkg: kg * 1000, left: kg * 1000 });
        if (has(v.rp)) s.buys.push({ id: uid(), item: food, desc: '', price: v.rp, kg, store: '', pet: '', date: ago(0), stk: false });
      }
      const o = { pet: a, food, g: v.g, times: v.times, ...(x?.times === v.times ? {} : { desde: Date.now() }) };
      if (x) Object.assign(x, o); else s.plan.push(o);
      return 'Rotina salva';
    },
  });
};

const racao: FormBuilder = (s, a) => {
  const x = by(s.foods, a);
  return form<{ name: string; pkg: number; left: number; price: Amount }>({
    title: x ? 'Editar ração' : 'Nova ração', del: x && ['foods', a],
    fields: [field('name', 'Nome', 'text', x?.name), field('pkg', 'Tamanho do pacote (kg)', 'num', x && x.pkg / 1000), field('left', 'Quanto tem agora (kg)', 'num', x && x.left / 1000), ...(x ? [] : [field('price', 'Valor pago (R$)', 'money?', '', undefined, 'opcional, entra nos gastos de hoje')])],
    save(v) {
      const o = { name: v.name, pkg: v.pkg * 1000, left: v.left * 1000 };
      if (x) { Object.assign(x, o); return 'Ração salva'; }
      const id = uid();
      s.foods.push({ id, ...o });
      if (has(v.price)) s.buys.push({ id: uid(), item: id, desc: '', price: v.price, kg: v.pkg, store: '', pet: '', date: ago(0), stk: false });
      return 'Ração salva';
    },
  });
};

const sacoareia: FormBuilder = (s) => form<{ left: number; use: number }>({
  title: 'Estoque de areia', editing: true, fields: [field('left', 'Quanto tem agora (kg)', 'num', s.sand.left), field('use', 'Uso por troca completa (kg)', 'num', s.sand.use)],
  save(v) { s.sand = { left: v.left, use: v.use, pkg: Math.max(s.sand.pkg, v.left) }; return 'Estoque atualizado'; },
});

const caixa: FormBuilder = (s, a) => {
  const x = by(s.boxes, a);
  return form<{ name: string; pets: string[]; times: string; every: number }>({
    title: x ? 'Editar caixa' : 'Nova caixa de areia', del: x && ['boxes', a], hint: x ? FROM_NOW : '',
    fields: [field('name', 'Nome ou lugar', 'text', x?.name), field('pets', 'Quem usa', 'pets', x?.pets ?? [], petOptions(s)), field('times', 'Horários de limpeza', 'times', x?.times ?? '08:00, 20:00', undefined, 'ex.: 08:00, 20:00'), field('every', 'Troca completa a cada (dias)', 'num', x?.every ?? 7)],
    save(v) {
      const o = { ...v, pets: [...v.pets, ...(x?.pets.filter((i) => petOf(s, i)?.arq) ?? [])], ...(x?.times === v.times ? {} : { desde: Date.now() }) };
      if (x) Object.assign(x, o); else s.boxes.push({ id: uid(), ...o });
      return 'Caixa salva';
    },
  });
};

/** A starting point the person can change, as the meal times already have. */
const USUAL: Record<string, string> = { [WATER]: '08:00, 20:00', [PLAY]: '19:00' };
/** A care id edits it; "p:pet:name" starts from a suggestion. */
const rotina: FormBuilder = (s, a, here) => {
  const x = by(s.care, a), [, who, name] = a.startsWith('p:') ? a.split(':') : [], p = petOf(s, x?.pet ?? who);
  return form<{ pet: string; name: string; how: string; every: number; times: string; start: string }>({
    title: x ? 'Editar cuidado' : 'Novo cuidado na rotina', need: ['pets'], del: x && ['care', a], hint: x ? FROM_NOW : 'Aparece em Hoje quando chega a hora.',
    fields: [whoField(s, 'Bicho', here, x?.pet, who), field('name', 'Cuidado', 'text', x?.name ?? name, p ? SUGGESTED[p.sp] : CARES), field('how', 'Como fazer', 'area?', x?.how, undefined, 'aparece em Hoje'), field('every', 'Repete a cada (dias)', 'num', x?.every ?? 1, undefined, '1 é todo dia'),
      field('times', 'Horários', 'times', x?.times ?? USUAL[name ?? ''], undefined, 'ex.: 07:15, 18:00'), field('start', 'Começa em', 'date', x?.start ?? ago(0))],
    save(v) {
      const o = { ...v, every: Math.max(1, Math.round(v.every)), ...(x?.times === v.times ? {} : { desde: Date.now() }) };
      if (x) Object.assign(x, o); else s.care.push({ id: uid(), ...o });
      return 'Rotina salva';
    },
  });
};

const remedio: FormBuilder = (s, a, here) => {
  const x = by(s.meds, a), was = readDose(x?.dose), free = (un: string, dose: string) => un === FREE || (!un && !!dose);
  return form<{ pet: string; name: string; un: string; qt: string; dose: string; obs: string; times: string; start: string; end: string; price?: Amount }>({
    title: x ? 'Editar remédio' : 'Novo remédio', need: ['pets'], del: x && ['meds', a], hint: x ? FROM_NOW : 'Copie da receita. Depois, marque cada dose em Hoje.',
    fields: [whoField(s, 'Bicho', here, x?.pet, after(a, 'p:')), field('name', 'Nome', 'text', x?.name), field('un', 'Quanto dar', 'pick', was.un, UNIT_OPTIONS), field('qt', 'Quantidade', 'quick?', was.qt, undefined, 'como está na receita, ex.: 2,5 ou ½'), field('dose', 'Escreva como está na receita', 'text?', was.un === FREE ? x?.dose : '', undefined, 'ex.: 1 comprimido de manhã e meio à noite'), field('times', 'Horários', 'times', x?.times, undefined, 'ex.: 08:00, 20:00'), field('start', 'Começa em', 'date', x?.start ?? ago(0)),
      field('end', 'Termina em', 'date?', x?.end, undefined, 'deixe em branco se não tem data para acabar'), field('obs', 'Observação', 'area?', x?.obs, undefined, 'ex.: dar com comida. Aparece em Hoje'), ...(x ? [] : [field('price', 'Valor pago (R$)', 'money?', '', undefined, 'opcional, entra nos gastos')])],
    show: (get) => { const f = free(get('un') as string, get('dose') as string); return { dose: f, qt: !!get('un') && !f }; }, quick: (get) => ({ qt: QUICK[get('un') as string] ?? [] }), hints: (get) => ({ qt: UNIT_HINTS[get('un') as string] }),
    check: (v) => (free(v.un, v.dose) ? !v.dose && ['dose', 'Escreva quanto dar.'] : !v.un ? ['un', 'Escolha comprimido, líquido ou outra opção.'] : !amountText(v.qt) && ['qt', 'Escreva um número, como 2,5 ou ½.']) || (!!v.end && v.end < v.start && ['end', 'Precisa ser depois do começo.']),
    save({ price, un, qt, ...v }) {
      if (!free(un, v.dose)) v.dose = doseText(qt, un);
      if (x) { Object.assign(x, v, x.times === v.times ? {} : { desde: Date.now() }); return 'Remédio salvo'; }
      s.meds.push({ id: uid(), desde: Date.now(), ...v });
      if (has(price)) s.buys.push({ id: uid(), item: 'remedio', desc: v.name, price, kg: '', store: '', pet: v.pet, date: ago(0), stk: false });
      return 'Remédio salvo';
    },
  });
};

const jeito: FormBuilder = (s, a) => {
  const p = petOf(s, a)!;
  return form<Record<string, string>>({
    title: `O jeito ${of(p)}`, editing: true, hint: 'Escreva como contaria para quem vai cuidar no seu lugar. Vai junto no relatório.',
    fields: JEITO.map(([k, title, hint]) => field(k, title, 'area?', p.j?.[k], undefined, hint)), save(v) { p.j = v; return 'Anotado'; },
  });
};

/** A clinic id edits it, "p:pet" chooses the clinic of one pet, nothing creates one. */
const clinica: FormBuilder = (s, a) => {
  const who = after(a, 'p:'), p = petOf(s, who), x = who ? undefined : by(s.clin, a), others = p ? s.clin.filter((c) => c.id !== p.cli) : [];
  return form<{ esc?: string; name: string; tel: string; vet: string; end: string; h: string; pets?: string[] }>({
    title: x ? 'Editar clínica' : p ? `Clínica ${of(p)}` : 'Nova clínica', need: ['pets'], del: x && ['clin', x.id], hint: x || p ? 'As idas já registradas continuam com o nome da clínica daquele dia.' : '',
    fields: [...(others.length ? [field('esc', 'Qual', 'pick', others[0].id, [...others.map((c): [string, string] => [c.id, c.name]), ['nova', 'Outra clínica']])] : []),
      field('name', 'Nome', 'text?', x?.name, undefined, 'da clínica ou do veterinário'), field('tel', 'Telefone', 'tel?', x?.tel, undefined, 'com DDD'), field('vet', 'Veterinário', 'text?', x?.vet), field('end', 'Endereço', 'text?', x?.end), field('h', 'Horário', 'text?', x?.h, undefined, 'ex.: aberta 24 horas'),
      ...(p ? [] : [field('pets', 'Quem vai nela', 'pets?', active(s).filter((q) => (x ? q.cli === x.id : !q.cli)).map((q) => q.id), petOptions(s))])],
    show: (get) => { const n = !others.length || get('esc') === 'nova'; return { name: n, tel: n, vet: n, end: n, h: n }; },
    check: (v) => (v.esc && v.esc !== 'nova' ? undefined : !v.name ? ['name', 'Diga o nome da clínica.'] : badPhone(v.tel) && ['tel', SHORT_PHONE]),
    save({ esc, pets, ...v }) {
      let id = esc && esc !== 'nova' ? esc : x?.id;
      if (x) Object.assign(x, v);
      else if (!id) { id = uid(); s.clin.push({ id, ...v }); }
      if (p) p.cli = id;
      else active(s).forEach((q) => { if (pets?.includes(q.id)) q.cli = id; else if (q.cli === id) q.cli = ''; });
      return 'Clínica salva';
    },
  });
};

const restaurar: FormBuilder = (s) => {
  const count = (x: State) => `${pl(x.pets.length, 'bicho', 'bichos')} e ${pl(recordCount(x), 'registro', 'registros')}`;
  return form<{ txt: string }>({
    title: 'Usar uma cópia guardada', hint: 'Troca tudo que está neste aparelho pelo que está na cópia. Dá para desfazer logo depois.',
    fields: [field('arq', 'Arquivo da cópia', 'json?'), field('txt', 'Ou cole o texto da cópia', 'area?')],
    check: (v) => !clean(v.txt) && ['txt', 'Este texto não é uma cópia do Fucim.'], ask: (v) => ({ q: `Entram ${count(clean(v.txt)!)}. Saem ${count(s)}.`, yes: 'Usar a cópia', no: 'Voltar' }),
    save(v) { const next = clean(v.txt)!; delete s.setup; delete s.skip; delete s.bk; Object.assign(s, next); return `Cópia recuperada: ${pl(s.pets.length, 'bicho', 'bichos')}`; },
  });
};
export const recordCount = (s: State) => s.log.length + s.vax.length + s.visits.length + s.buys.length + s.w.length + s.syms.length + s.ills.length + s.docs.length + s.cios.length + s.cruz.length;

export const SETUP = { pet, plano, racao, sacoareia, caixa, rotina, remedio, jeito, clinica, restaurar };
