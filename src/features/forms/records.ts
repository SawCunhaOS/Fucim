import { cleanBox, giveBack, live, match, nameOf, rekey, round2 } from '@/shared/lib/care';
import { clinicOf } from '@/shared/lib/clinics';
import { addDays, ago, day, fd, hhmm, iso, localStamp } from '@/shared/lib/dates';
import { DISEASES, ILL_HINTS, ILL_STATES, treatments } from '@/shared/lib/diseases';
import { howMuch } from '@/shared/lib/dose';
import { CAST_REASON } from '@/shared/lib/welfare';
import { isCategory, spend, stock } from '@/shared/lib/money';
import { brl, by, has, join, nf, plain, uid } from '@/shared/lib/text';
import { VAX_KINDS, type Amount, type Buy, type Cure, type IllState, type State, type Treatment, type Vax, type Visit } from '@/shared/lib/types';
import { CARES, NO_FUTURE, SYMPTOMS, after, later, notFuture, petOptions, pick, unique, whenFields, whenOf, whoField, type When } from './common';
import { field, form, type FormBuilder, type Next } from './types';

const OPS: [string, string][] = [['limpeza', 'Limpeza (retirei os torrões)'], ['troca', 'Troca completa']];
const same = (list: string[]): [string, string][] => list.map((k) => [k, k]);

const refeicao: FormBuilder = (s, _a, here) => {
  const p = s.plan.find((x) => x.pet === pick(s, '', here));
  return form<When & { pet: string; food: string; g: number }>({
    title: 'Registrar refeição', need: ['pets', 'foods'], more: ['quando', 'note'], check: notFuture,
    fields: [whoField(s, 'Quem comeu', here), field('food', 'O quê', 'sel', p?.food ?? s.foods[0]?.id, s.foods.map((f): [string, string] => [f.id, f.name])), field('g', 'Quantidade (gramas)', 'num', p?.g), ...whenFields()],
    follow(id, get, set) {
      const plans = s.plan.filter((x) => x.pet === get('pet'));
      if (id === 'pet' && plans[0]) set('food', plans[0].food);
      const x = plans.find((y) => y.food === get('food'));
      if (x) set('g', x.g);
    },
    save(v) {
      const f = by(s.foods, v.food)!, used = Math.min(f.left, v.g), ts = whenOf(v), t = match(s, 'refeicao', ts, (x) => x.pet === v.pet && x.food === v.food);
      s.log.push({ id: uid(), ts, type: 'refeicao', pet: v.pet, food: v.food, g: v.g, used, note: v.note, ...(t && { key: t.key }) });
      f.left -= used;
      return t ? `Refeição registrada. A das ${t.time} ficou feita em Hoje` : 'Refeição registrada';
    },
  });
};

const areia: FormBuilder = (s) => form<When & { box: string; op: string }>({
  title: 'Registrar areia', need: ['boxes'], more: ['quando', 'note'], check: notFuture,
  fields: [field('box', 'Caixa', 'sel', s.boxes[0]?.id, s.boxes.map((b): [string, string] => [b.id, b.name])), field('op', 'O que foi feito', 'sel', 'limpeza', OPS), ...whenFields(undefined, '', 'ex.: xixi com cor diferente')],
  save: (v) => cleanBox(s, v.box, v.op, whenOf(v), v.note),
});

const cuidado: FormBuilder = (s, _a, here) => form<When & { pet: string; name: string }>({
  title: 'Registrar cuidado', need: ['pets'], more: ['quando', 'note'], check: notFuture,
  fields: [whoField(s, 'Quem recebeu', here), field('name', 'O que foi feito', 'text', '', CARES, 'passeio, banho'), ...whenFields()],
  save(v) {
    const ts = whenOf(v), t = match(s, 'cuidado', ts, (x) => x.pet === v.pet && plain(x.name ?? '') === plain(v.name));
    s.log.push({ id: uid(), ts, type: 'cuidado', pet: v.pet, name: t?.name ?? v.name, note: v.note, ...(t && { key: t.key }) });
    return t ? `${t.name} registrado. O das ${t.time} ficou feito em Hoje` : `${v.name}: registrado`;
  },
});

const dose: FormBuilder = (s, a, here) => {
  const meds = s.meds.filter((m) => live(s, m.pet) && (!here || m.pet === here)), x = by(meds, a), ask = meds.length > 1 && !x;
  return form<When & { med: string }>({
    title: 'Dei um remédio', need: ['pets', 'meds'], any: meds.length > 0,
    fields: [field('med', 'Qual remédio', 'sel', x?.id ?? (ask ? '' : meds[0]?.id), [...(ask ? [['', 'Escolha o remédio'] as [string, string]] : []), ...meds.map((m): [string, string] => [m.id, `${m.name}, ${nameOf(s, m.pet)}`])]), ...whenFields()],
    hintFor: (get) => { const m = by(s.meds, get('med') as string); return m ? `Anotado no cadastro: ${howMuch(m)}.` : ''; },
    check: (v) => (v.med ? notFuture(v) : ['med', 'Escolha o remédio.']),
    save(v) {
      const m = by(s.meds, v.med)!, ts = whenOf(v), t = match(s, 'remedio', ts, (y) => y.key.split('|')[2] === m.id);
      s.log.push({ id: uid(), ts, type: 'remedio', pet: m.pet, name: m.name, dose: m.dose, note: v.note, ...(t && { key: t.key }) });
      return t ? `Dose registrada. A das ${t.time} ficou feita em Hoje` : 'Dose registrada';
    },
  });
};

/** Corrects one record of the diary: the stock and the mark in Today follow. Only the person ever does this. */
const marca: FormBuilder = (s, a, here) => {
  const l = by(s.log, a);
  if (!l) return form({ title: 'Registro apagado', fields: [], save: () => 'Nada mudou' });
  const T = l.type, when = whenFields(l.ts, l.note);
  const keep = (all: [string, string][], id?: string, name?: string): [string, string][] => (!id || all.some((x) => x[0] === id) ? all : [...all, [id, name ?? 'Removido']]);
  const meds = s.meds.filter((m) => live(s, m.pet) || m.pet === l.pet), own = l.key?.split('|')[2], current = by(meds, own) ? own! : '=';
  return form<When & { pet: string; food: string; g: number; box: string; op: string; name: string; med: string; dose: string }>({
    title: { refeicao: 'Corrigir refeição', areia: 'Corrigir areia', cuidado: 'Corrigir cuidado', remedio: 'Corrigir remédio dado' }[T], free: 'dose', del: ['log', a], check: notFuture,
    hint: l.key ? 'Se marcou sem querer, apague: o cuidado volta a ficar pendente.' : 'Muda só este registro.',
    fields: [...(T === 'refeicao' ? [whoField(s, 'Quem comeu', here, l.pet), field('food', 'O quê', 'sel', l.food, keep(s.foods.map((f) => [f.id, f.name]), l.food, l.nm)), field('g', 'Quantidade (gramas)', 'num', l.g)]
      : T === 'areia' ? [field('box', 'Caixa', 'sel', l.box, keep(s.boxes.map((b) => [b.id, b.name]), l.box, l.nm)), field('op', 'O que foi feito', 'sel', l.op, OPS)]
        : T === 'cuidado' ? [whoField(s, 'Quem recebeu', here, l.pet), field('name', 'O que foi feito', 'text', l.name, CARES)]
          : [field('med', 'Qual remédio', 'sel', current, [...(current === '=' ? [['=', `${l.name}, ${nameOf(s, l.pet)}`] as [string, string]] : []), ...meds.map((m): [string, string] => [m.id, `${m.name}, ${nameOf(s, m.pet)}`])]), field('dose', 'Quanto foi dado', 'text?', l.dose)]), ...when],
    follow(id, get, set) { if (id === 'med') set('dose', by(s.meds, get('med') as string)?.dose); },
    save(v) {
      const ts = v.quando === localStamp(l.ts) ? l.ts : new Date(v.quando).getTime();
      let moved = iso(new Date(ts)) !== iso(new Date(l.ts)), ok: Parameters<typeof rekey>[2];
      l.ts = ts; l.note = v.note;
      if (T === 'refeicao') {
        moved ||= v.pet !== l.pet || v.food !== l.food;
        if (v.food !== l.food || v.g !== l.g) {
          giveBack(s, l);
          if (v.food !== l.food) delete l.nm;
          const f = by(s.foods, v.food);
          l.used = f ? Math.min(f.left, v.g) : 0;
          if (f) f.left -= l.used;
        }
        Object.assign(l, { pet: v.pet, food: v.food, g: v.g });
        ok = (t) => t.pet === l.pet && t.food === l.food;
      } else if (T === 'areia') {
        moved ||= v.box !== l.box || v.op !== l.op;
        if (v.op !== l.op) { giveBack(s, l); l.used = v.op === 'troca' ? Math.min(s.sand.left, s.sand.use) : 0; s.sand.left = round2(s.sand.left - l.used); }
        if (v.box !== l.box) { delete l.nm; delete l.pets; }
        l.box = v.box; l.op = v.op;
        ok = (t) => l.op === 'limpeza' && t.box === l.box;
      } else if (T === 'cuidado') {
        moved ||= v.pet !== l.pet || plain(v.name) !== plain(l.name ?? '');
        l.pet = v.pet; l.name = v.name;
        ok = (t) => t.pet === l.pet && plain(t.name ?? '') === plain(v.name);
      } else {
        const m = v.med === current ? undefined : by(s.meds, v.med);
        if (m) { moved = true; l.pet = m.pet; l.name = m.name; }
        l.dose = v.dose;
        ok = (t) => t.key.split('|')[2] === v.med;
      }
      if (moved) rekey(s, l, ok);
      return 'Registro corrigido';
    },
  });
};

const sintoma: FormBuilder = (s, a, here) => {
  const x = by(s.syms, after(a, 'e:'));
  return form<{ pet: string; kinds: string[]; note: string; date: string; time: string }>({
    title: x ? 'Editar anotação' : 'Anotar sintoma', need: ['pets'], del: x && ['syms', x.id], hint: 'É um registro para contar ao veterinário. O app não avalia sintomas: se algo preocupar, ligue para ele.',
    fields: [whoField(s, 'Quem', here, x?.pet, after(a, 'p:')), field('kinds', 'O que você notou', 'chips', x?.kinds ?? [], unique([...SYMPTOMS, ...(x?.kinds ?? [])])), field('note', 'Detalhes', 'area?', x?.note), field('date', 'Data', 'date', x?.date ?? ago(0)), field('time', 'Hora', 'time?', x ? x.time : hhmm(new Date()))],
    check: (v) => (!v.kinds.length && !v.note ? ['kinds', 'Marque o que notou ou escreva nos detalhes.'] : later(v.date) && ['date', NO_FUTURE]),
    save(v) {
      if (x) { Object.assign(x, v); return 'Anotado no diário'; }
      const id = uid();
      s.syms.push({ id, ...v });
      return { msg: 'Anotado no diário', go: { menu: `s:${id}` } };
    },
  });
};

/** "e:id" edits; "p:pet:key" marks one from the list, "p:pet" one written by hand. */
const doenca: FormBuilder = (s, a, here) => {
  const x = by(s.ills, after(a, 'e:')), [, who, k] = a.startsWith('p:') ? a.split(':') : [], d = DISEASES.find((y) => y.k === (x ? x.k : k)), known = x?.cura || d?.cura || '';
  return form<{ pet: string; name: string; cura: Cure; st: IllState; tr: Treatment; date: string; fim: string; note: string }>({
    title: x?.name ?? (d ? d.nome : 'Marcar outra doença'), need: ['pets'], del: x && ['ills', x.id],
    fields: [whoField(s, 'Bicho', here, x?.pet, who), field('name', 'Nome da doença', 'text', x?.name ?? d?.nome), field('st', 'Como está', 'pick', x?.st ?? 'suspeita', ILL_STATES), field('cura', 'Essa doença tem cura?', 'pick', known, [['', 'Não sei'], ['pode', 'Tem'], ['nao', 'Não tem']]),
      field('tr', 'Tratamento', 'pick', x?.tr ?? '', treatments(d ? known : '')), field('date', 'Desde quando', 'date?', x?.date, undefined, 'pode ser aproximado'), field('fim', 'Quando ficou curado', 'date?', x?.fim, undefined, 'pode ser aproximado'), field('note', 'O que você quer contar ao veterinário', 'area?', x?.note)],
    show: (get) => { const yes = get('st') === 'sim'; return { name: !d, cura: !d, tr: yes && d?.trata !== false, fim: yes && get('tr') === 'curado' }; },
    hintFor: (get) => join([ILL_HINTS[get('st') as IllState], d && get('st') === 'sim' && d.curatxt, 'Vai para o relatório do veterinário.'], ' '),
    check: (v) => (later(v.date) ? ['date', NO_FUTURE] : v.st === 'sim' && v.tr === 'curado' && v.cura === 'nao' ? ['tr', 'Você marcou que não tem cura. Escolha outra opção de tratamento.'] : v.st === 'sim' && v.tr === 'curado' && (later(v.fim) ? ['fim', NO_FUTURE] : !!v.fim && !!v.date && v.fim < v.date && ['fim', 'Precisa ser depois do começo.'])),
    save(v) {
      const yes = v.st === 'sim', o = { ...v, tr: yes ? v.tr : '' as const, fim: yes && v.tr === 'curado' ? v.fim : '', tec: d ? x?.tec || d.tec : v.name };
      if (x) Object.assign(x, o); else s.ills.push({ id: uid(), k: d?.k ?? '', ...o });
      return x ? 'Anotação corrigida' : 'Marcada para o relatório';
    },
  });
};

const doc: FormBuilder = (s, a, here) => {
  const x = by(s.docs, after(a, 'e:')), [, who, kind] = a.startsWith('p:') ? a.split(':') : [];
  return form<{ pet: string; img: string; kind: string; title: string; date: string }>({
    title: x ? 'Editar documento' : 'Guardar exame, foto ou receita', need: ['pets'], del: x && ['docs', x.id],
    fields: [whoField(s, 'De quem', here, x?.pet, who), field('img', 'Foto ou PDF', 'doc', x?.img), field('kind', 'O que é', 'sel', x?.kind ?? kind ?? 'Foto', same(['Foto', 'Carteirinha', 'Receita', 'Exame', 'Outro'])), field('title', 'Nome', 'text?', x?.title), field('date', 'Data', 'date', x?.date ?? ago(0))],
    check: (v) => (!v.img ? ['img', 'Escolha uma foto ou um PDF.'] : later(v.date) && ['date', NO_FUTURE]),
    save(v) { if (x) Object.assign(x, v); else s.docs.push({ id: uid(), ...v }); return x ? 'Documento corrigido' : 'Documento guardado'; },
  });
};

/** Whole days typed by the person; 0 when it is not clear. */
const repeat = (x: unknown) => (/^[1-9]\d{0,2}$/.test(String(x).trim()) ? Number(x) : 0);
/** "e:id" edits a dose, "v:id" is a new dose of the same vaccine, "p:pet:kind" starts blank. */
const vacina: FormBuilder = (s, a, here) => {
  const ed = by(s.vax, after(a, 'e:')), v0 = ed ?? by(s.vax, after(a, 'v:')), [, who, kind] = a.startsWith('p:') ? a.split(':') : [], seen = v0?.pet ?? pick(s, who, here);
  return form<Omit<Vax, 'id' | 'price' | 'cada'> & { price: Amount; cada: string }>({
    title: ed ? 'Editar registro' : v0 ? `Nova dose: ${v0.name}` : 'Registrar vacina ou remédio de verme e pulga', need: ['pets'], del: ed && ['vax', ed.id], more: ['vet', 'lot', 'img'],
    hint: !ed && v0 && has(v0.price) ? `Da última vez: ${brl(v0.price)}, em ${fd(v0.date)}.` : '',
    fields: [whoField(s, 'Bicho', here, v0?.pet, who), field('kind', 'Tipo', 'sel', v0?.kind ?? kind ?? 'vacina', Object.entries(VAX_KINDS)),
      field('name', 'Nome', 'text', v0?.name, unique([...s.vax.filter((y) => !seen || y.pet === seen).map((y) => y.name), 'V4', 'V5', 'Antirrábica', 'V8', 'V10', 'Gripe canina', 'FeLV']), 'como está na carteirinha'),
      field('date', 'Data', 'date', ed?.date ?? ago(0)), field('price', 'Valor pago (R$)', 'money?', ed?.price), field('cada', 'Repete a cada (dias)', 'quick?', v0?.cada ? String(v0.cada) : '', ['30', '40', '60', '90'], 'como diz a caixa ou o veterinário'),
      field('next', 'Próxima dose', 'date?', ed ? ed.next : v0?.cada ? addDays(ago(0), v0.cada) : '', undefined, 'data que o veterinário anotou'),
      field('vet', 'Quem aplicou', 'text?', v0?.vet), field('lot', 'Lote', 'text?', ed?.lot, undefined, 'número que vem no adesivo da vacina'), field('img', 'Foto do adesivo da vacina (opcional)', 'image?', ed?.img)],
    check: (v) => (later(v.date) ? ['date', NO_FUTURE] : v.kind !== 'vacina' && !!v.cada && !repeat(v.cada) ? ['cada', 'Informe os dias, de 1 a 999.'] : !!v.next && v.next <= v.date && ['next', 'Precisa ser depois da dose registrada.']),
    show: (get) => ({ cada: get('kind') !== 'vacina' }),
    follow(id, get, set) {
      const n = repeat(get('cada'));
      if (id === 'cada' && n && get('date')) set('next', addDays(get('date') as string, n), true);
      if (id === 'date' && n && get('date') && get('kind') !== 'vacina') set('next', addDays(get('date') as string, n), !ed);
      if (id === 'next') set('cada', '', true);
    },
    ask: (v) => (v.next || (ed && !ed.next) ? undefined : { q: 'Sem a próxima data, o app não avisa quando vencer.', yes: 'Não tem próxima', no: 'Anotar a data', field: 'next' }),
    save({ cada, ...v }) { const n = v.kind === 'vacina' ? 0 : repeat(cada), o = { ...v, ...((n || ed?.cada) && { cada: n || '' as const }) }; if (ed) Object.assign(ed, o); else s.vax.push({ id: uid(), ...o }); return `${v.name}: registro salvo`; },
  });
};

/** An id edits a visit, "f:id" also marks it as done, "p:pet:symptom" books one, "d:pet" records one that already happened. */
const consulta: FormBuilder = (s, a, here) => {
  const finish = after(a, 'f:'), x = by(s.visits, finish ?? a), done = !a.startsWith('p:') && !x, [, who, sym] = a.split(':'), sy = x ? undefined : by(s.syms, sym), wasDone = x?.done;
  const clinic = clinicOf(s, pick(s, who, here));
  return form<Omit<Visit, 'id' | 'retId'>>({
    title: 'Ida ao veterinário', need: ['pets'], del: x && ['visits', x.id], more: ['clinic', 'vet', 'notes', 'ret'],
    fields: [field('done', 'Esta ida ao veterinário', 'seg', x ? !!finish || x.done : done, ['Já foi', 'Vou marcar']), whoField(s, 'Bicho', here, x?.pet, who), field('kind', 'Tipo', 'sel', x?.kind ?? 'Consulta', same(unique(['Consulta', 'Retorno', 'Exame', 'Emergência', 'Cirurgia', x?.kind]))),
      field('reason', 'Motivo', 'text', x?.reason ?? (sy ? sy.kinds.join(', ') || sy.note : sym === 'cast' ? CAST_REASON : '')), field('date', 'Data', 'date', x?.date ?? (done ? ago(0) : iso(day(1)))), field('time', 'Hora', 'time?', x?.time),
      field('cost', 'Valor do atendimento (R$)', 'money?', x?.cost), field('extra', 'Exames, curativos e outros (R$)', 'money?', x?.extra),
      field('clinic', 'Clínica', 'text?', x ? x.clinic : clinic?.name, unique([...s.clin.map((c) => c.name), ...s.visits.map((v) => v.clinic)])), field('vet', 'Quem atendeu', 'text?', x ? x.vet : clinic?.vet),
      field('notes', 'O que o veterinário disse', 'area?', x?.notes), field('ret', 'Data de retorno', 'date?', x?.ret, undefined, 'já deixa marcada')],
    show: (get) => ({ cost: get('done'), extra: get('done'), notes: get('done'), ret: get('done') }),
    follow(id, get, set) {
      if (id === 'pet' && !x) { const c = clinicOf(s, get('pet') as string); set('clinic', c?.name ?? ''); set('vet', c?.vet ?? ''); }
      if (id === 'done') set('date', get('done') ? ago(0) : iso(day(1)));
    },
    check: (v) => (!v.done && v.date < ago(0) ? ['date', 'Essa data já passou. A ida já aconteceu?'] : v.done && later(v.date) ? ['date', 'Uma ida que já aconteceu não pode ter data futura.'] : !!v.ret && v.ret <= v.date && ['ret', 'Precisa ser depois desta data.']),
    save(v) {
      const before = x?.ret ?? '', booked = x && (by(s.visits, x.retId) ?? s.visits.find((y) => y.pet === x.pet && !y.done && y.kind === 'Retorno' && !!before && y.date === before && y.reason === `Retorno: ${x.reason}`));
      const n: Visit = x ? Object.assign(x, v) : { id: uid(), ...v };
      if (!x) s.visits.push(n);
      const go: Next | undefined = v.done && !wasDone ? { menu: `c:${n.id}` } : undefined, say = (msg: string) => ({ msg, go }), ret = v.ret ?? '';
      if (ret === before) return say(v.done ? 'Ida ao veterinário salva' : 'Consulta marcada');
      if (booked && !booked.done) {
        if (ret) { booked.date = ret; n.retId = booked.id; return say('Salvo, com a data do retorno trocada'); }
        s.visits = s.visits.filter((y) => y !== booked); delete n.retId;
        return say('Salvo, sem retorno marcado');
      }
      if (!ret) return say('Ida ao veterinário salva');
      n.retId = uid();
      s.visits.push({ id: n.retId, pet: v.pet, kind: 'Retorno', reason: `Retorno: ${v.reason}`, date: ret, time: '', clinic: v.clinic, vet: v.vet, done: false, notes: '', cost: '', extra: '', ret: '' });
      return say('Salvo, com retorno marcado');
    },
  });
};

const peso: FormBuilder = (s, a, here) => {
  const x = by(s.w, after(a, 'e:'));
  return form<{ pet: string; kg: number; date: string }>({
    title: x ? 'Editar peso' : 'Registrar peso', need: ['pets'], del: x && ['w', x.id],
    fields: [whoField(s, 'Bicho', here, x?.pet, a), field('kg', 'Peso (kg)', 'num', x?.kg, undefined, 'menos de 1 kg: 86 gramas é 0,086'), field('date', 'Data', 'date', x?.date ?? ago(0))],
    check: (v) => later(v.date) && ['date', NO_FUTURE],
    save(v) { if (x) Object.assign(x, v); else s.w.push({ id: uid(), ...v }); return x ? 'Peso corrigido' : 'Peso registrado'; },
  });
};

/** Food and litter are priced by weight and may go to the stock. */
const isStock = (s: State, item: string) => item === 'areia' || !!by(s.foods, item) || !isCategory(item);
const owner = (b: Pick<Buy, 'item' | 'pet'>) => `${b.item}|${b.pet}`;
/** "b:id" edits a purchase; an item id starts with it already chosen. */
const compra: FormBuilder = (s, a, here) => {
  const x = by(s.buys, after(a, 'b:')), forPet = !x && !a ? here : '', item = x ? x.item : a, food = by(s.foods, item);
  const weight = (i: string): Amount => { const f = by(s.foods, i); return i === 'areia' ? s.sand.pkg : f ? f.pkg / 1000 : ''; };
  return form<{ item: string; desc: string; price: number; kg: Amount; store: string; pet: string; date: string; stk: boolean }>({
    title: x ? 'Editar gasto' : a ? `Comprei ${food?.name ?? 'areia'}` : 'Registrar gasto', del: x && ['buys', x.id],
    fields: [field('item', 'O quê', 'sel', item, [...(item ? [] : [['', 'Escolha o que comprou'] as [string, string]]), ...(x && !food && !isCategory(x.item) ? [[x.item, x.nm ?? 'Ração'] as [string, string]] : []), ...s.foods.map((f): [string, string] => [f.id, f.name]), ['areia', 'Areia'], ['remedio', 'Remédio'], ['outro', 'Outro (banho, brinquedo, hotel)']]),
      field('desc', 'Nome', 'text?', x?.desc, undefined, 'o que foi comprado'), field('price', 'Valor pago (R$)', 'money', x?.price), field('kg', 'Quantidade (kg)', 'num?', x ? x.kg : weight(item), undefined, 'para calcular o preço por kg'),
      field('store', 'Onde comprou', 'text?', x?.store, unique(s.buys.map((b) => b.store))), field('pet', 'Para quem', 'sel', x ? x.pet : forPet, [['', 'Casa toda (divide o valor)'], ...petOptions(s, x?.pet)]), field('date', 'Data', 'date', x?.date ?? ago(0)), field('stk', 'Somar ao estoque', 'chk', x ? !!x.stk : true)],
    show: (get) => { const i = get('item') as string, e = !!i && isStock(s, i); return { desc: i && !e, kg: e, stk: e }; },
    follow(id, get, set) {
      const i = get('item') as string;
      if (id === 'date') set('stk', get('date') === ago(0));
      if (id === 'item') { set('kg', weight(i)); set('pet', i && isStock(s, i) ? '' : forPet); }
    },
    hintFor(get) {
      const i = get('item') as string;
      if (x) { const k = owner({ item: i, pet: get('pet') as string }); return !get('pet') && k !== owner(x) && !x.prev?.[k] ? 'A divisão entre os bichos vai usar a rotina de hoje, porque a original não existe.' : ''; }
      const last = spend(s).find((e) => (i === 'areia' ? e.cat === 'areia' : e.food === i));
      return i && last && isStock(s, i) ? `Da última vez: ${brl(last.price)}${last.kg ? ` por ${nf(last.kg)} kg` : ''}${last.store ? `, ${last.store}` : ''}.` : '';
    },
    check: (v) => (!v.item ? ['item', 'Escolha o que comprou.'] : isStock(s, v.item) && !v.kg ? ['kg', 'Informe a quantidade para calcular o preço por kg.'] : !isStock(s, v.item) && !v.desc ? ['desc', 'Diga o que foi comprado.'] : later(v.date) && ['date', 'A compra não pode ser no futuro.']),
    save(raw) {
      const e = isStock(s, raw.item), v = { ...raw, kg: e ? raw.kg : ('' as const), desc: e ? '' : raw.desc, stk: e && raw.stk };
      if (!x) { s.buys.push({ id: uid(), ...v }); if (v.stk) stock(s, v, 1); return 'Gasto salvo'; }
      const sameItem = x.item === v.item, was = owner(x), now = owner(v);
      if (x.stk && v.stk && sameItem) { const d = (v.kg || 0) - (x.kg || 0); if (d) stock(s, { item: x.item, kg: d }, 1); } else { if (x.stk) stock(s, x, -1); if (v.stk) stock(s, v, 1); }
      // the original share is kept aside and comes back if the change is undone by hand
      if (was !== now) { (x.prev ??= {})[was] = { split: x.split, nm: x.nm }; delete x.split; if (!sameItem) delete x.nm; Object.assign(x, x.prev[now]); }
      Object.assign(x, v);
      return 'Gasto salvo';
    },
  });
};

export const RECORDS = { refeicao, areia, cuidado, dose, marca, sintoma, doenca, doc, vacina, consulta, peso, compra };
