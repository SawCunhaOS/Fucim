import { birthWindow, kinship, pupsOf, pupsText, windowText } from '@/shared/lib/breeding';
import { live, pet } from '@/shared/lib/care';
import { ago } from '@/shared/lib/dates';
import { by, nf, of, pl, uid } from '@/shared/lib/text';
import type { Amount, Pup } from '@/shared/lib/types';
import { NO_FUTURE, after, later } from './common';
import { nextColor } from './setup';
import { field, form, type FormBuilder } from './types';

const gone = () => form({ title: 'Registro apagado', fields: [], save: () => 'Nada mudou' });

const cio: FormBuilder = (s, a) => {
  const x = by(s.cios, after(a, 'e:')), who = x?.pet ?? a.slice(2);
  return form<{ start: string; end: string; note: string }>({
    title: x ? 'Editar cio' : `Cio ${of(pet(s, who))}`, del: x && ['cios', x.id],
    fields: [field('start', 'Começou em', 'date', x?.start ?? ago(0)), field('end', 'Terminou em', 'date?', x?.end), field('note', 'Observação', 'area?', x?.note, undefined, 'sinais, comportamento')],
    check: (v) => (later(v.start) ? ['start', NO_FUTURE] : !!v.end && (v.end < v.start || later(v.end)) && ['end', 'Confira: precisa ficar entre o começo e hoje.']),
    save(v) { if (x) Object.assign(x, v); else s.cios.push({ id: uid(), pet: who, ...v }); return 'Cio anotado'; },
  });
};

const cruza: FormBuilder = (s, a) => {
  const x = by(s.cruz, after(a, 'e:')), id = x ? x.pet || x.macho : a.slice(2), p = pet(s, id);
  if (!p) return gone();
  const female = x ? !!x.pet : p.sex === 'Fêmea';
  const options = s.pets.filter((q) => q.id !== id && q.sp === p.sp && q.sex === (female ? 'Macho' : 'Fêmea') && ((live(s, q.id) && q.cast !== 'Sim') || (x && [x.pet, x.macho].includes(q.id))));
  const current = x ? (female && x.macho) || 'fora' : options[0]?.id ?? 'fora';
  return form<{ com: string; par: string; date: string; date2: string; price: Amount; note: string }>({
    title: x ? 'Editar cruza' : `Cruza ${of(p)}`, del: x && ['cruz', x.id],
    fields: [field('com', female ? 'Com qual macho' : 'Com qual fêmea', 'sel', current, [...options.map((q): [string, string] => [q.id, q.name]), ['fora', female ? 'Outro, de fora' : 'Outra, de fora']]), field('par', 'Nome', 'text?', x?.par, undefined, 'e de quem é'),
      field('date', 'Primeiro dia', 'date', x?.date ?? ago(0)), field('date2', 'Último dia', 'date?', x?.date2, undefined, 'se cruzaram mais de uma vez'), field('price', 'Valor pago (R$)', 'money?', x?.price), field('note', 'Observação', 'area?', x?.note)],
    show: (get) => ({ par: get('com') === 'fora' }),
    hintFor(get) {
      const q = pet(s, get('com') as string), kin = q && kinship(p, q);
      return kin ? `Atenção: pelo cadastro, os dois são ${kin}. Fale com o veterinário antes.` : q && !q.cast ? `${q.name} não tem a castração informada no cadastro.` : '';
    },
    check: (v) => (later(v.date) ? ['date', NO_FUTURE] : v.date2 && (v.date2 < v.date || later(v.date2)) ? ['date2', 'Confira: precisa ficar entre o primeiro dia e hoje.'] : !!x?.parto && v.date > x.parto && ['date', 'Precisa ser antes do nascimento.']),
    save({ com, ...v }) {
      const q = pet(s, com), o = { ...v, par: q ? q.name : v.par };
      if (x) { Object.assign(x, com === current && q ? { ...o, par: x.par } : o); if (female) x.macho = q?.id ?? ''; }
      else s.cruz.push({ id: uid(), st: '', prev: '', parto: '', vivos: '', perd: '', ...o, pet: female ? id : q?.id ?? '', macho: female ? q?.id ?? '' : id });
      if (q && !q.rep) q.rep = '1';
      return 'Cruza anotada';
    },
  });
};

const conf: FormBuilder = (s, a) => {
  const x = by(s.cruz, a);
  if (!x) return gone();
  const own = { ...x, prev: '' };
  return form<{ prev: string }>({
    title: 'Gestação confirmada', editing: x.st === 'sim', hint: birthWindow(s, own) ? `Pela data da cruza, o parto seria ${windowText(s, own)}. Se o veterinário deu uma data, ela vale mais.` : 'Anote a data que o veterinário deu.',
    fields: [field('prev', 'Previsão do veterinário', 'date?', x.prev)], check: (v) => !!v.prev && v.prev < x.date && ['prev', 'Precisa ser depois da cruza.'],
    save(v) { x.st = 'sim'; x.prev = v.prev; return 'Gestação anotada'; },
  });
};

const parto: FormBuilder = (s, a) => {
  const x = by(s.cruz, a);
  if (!x) return gone();
  const listed = pupsOf(s, x).length;
  return form<{ parto: string; vivos: string; perd: string }>({
    title: x.parto ? 'Editar nascimento' : 'Nascimento', editing: !!x.parto, hint: x.parto ? '' : 'Cada filhote ganha uma linha para sexo, marca, peso e destino.',
    fields: [field('parto', 'Data', 'date', x.parto || ago(0)), field('vivos', 'Quantos nasceram vivos', 'text', x.parto ? String(x.vivos) : ''), field('perd', 'Perdas no parto', 'text?', x.parto && x.perd ? String(x.perd) : '')],
    check: (v) => (later(v.parto) || v.parto < x.date ? ['parto', 'Precisa ficar entre a cruza e hoje.'] : !/^\d{1,2}$/.test(v.vivos) || Number(v.vivos) > 30 ? ['vivos', 'Escreva um número, de 0 a 30.'] : v.perd && !/^\d{1,2}$/.test(v.perd) ? ['perd', 'Escreva só o número.'] : Number(v.vivos) < listed && ['vivos', `Já há ${pupsText(listed)} na lista. Apague antes o que estiver a mais.`]),
    save(v) {
      const n = Number(v.vivos);
      Object.assign(x, { parto: v.parto, vivos: n, perd: Number(v.perd) || 0, st: 'sim' });
      for (let i = listed; i < n; i++) s.fil.push({ id: uid(), cruz: x.id, name: `Filhote ${i + 1}`, sexo: '', marca: '', dest: '', quem: '', ddata: '', pid: '' });
      return n ? `Nascimento registrado: ${pupsText(n)}` : 'Nascimento registrado';
    },
  });
};

const filhote: FormBuilder = (s, a) => {
  const x = by(s.fil, a), c = by(s.cruz, x?.cruz), m = pet(s, c?.pet) ?? pet(s, c?.macho);
  if (!x || !c || !m) return gone();
  return form<Pick<Pup, 'name' | 'sexo' | 'dest'> & { marca: string; quem: string; ddata: string }>({
    title: x.name, del: ['fil', a],
    fields: [field('name', 'Nome', 'text', x.name), field('sexo', 'Sexo', 'pick', x.sexo, [['', 'Não sei'], ['Fêmea', 'Fêmea'], ['Macho', 'Macho']]), field('marca', 'Como reconhecer', 'text?', x.marca, undefined, 'cor, mancha, fitinha'), field('dest', 'Situação', 'pick', x.dest, [['', 'Na ninhada'], ['casa', 'Fica em casa'], ['lar', 'Novo lar'], ['perda', 'Faleceu']]),
      field('quem', 'Com quem ficou', 'text?', x.quem), field('ddata', 'Data', 'date?', x.ddata)],
    show: (get) => ({ quem: get('dest') === 'lar', ddata: get('dest') === 'lar' || get('dest') === 'perda' }), hintFor: (get) => (get('dest') === 'casa' && !pet(s, x.pid) ? 'Ao salvar, ele vira um bicho da casa, com pai, mãe e pesos.' : ''),
    check: (v) => !!v.ddata && (v.ddata < c.parto || later(v.ddata)) && ['ddata', 'Precisa ficar entre o nascimento e hoje.'],
    save(v) {
      Object.assign(x, v);
      if (v.dest !== 'casa' || pet(s, x.pid)) return 'Filhote salvo';
      const id = uid(), par = c.par ?? '';
      x.pid = id;
      s.pets.push({ id, name: v.name, sp: m.sp, sex: v.sexo, birth: c.parto, al: '', fur: m.fur, pat: m.pat, col: nextColor(s), breed: m.breed ?? '', cast: 'Não', chip: '', rg: '', cli: m.cli ?? '', mae: c.pet, maen: c.pet ? '' : par, pai: c.macho, pain: c.macho ? '' : par });
      s.fw.filter((w) => w.fil === x.id).forEach((w) => s.w.push({ id: uid(), pet: id, kg: w.g / 1000, date: w.date }));
      return { msg: `${v.name} entrou na casa`, go: { form: 'plano', a: id } };
    },
  });
};

const pesof: FormBuilder = (s, a) => {
  const c = by(s.cruz, a);
  if (!c) return gone();
  const pups = pupsOf(s, c).filter((f) => !f.dest);
  const last = (id: string) => s.fw.filter((w) => w.fil === id).sort((p, q) => p.date.localeCompare(q.date)).at(-1);
  return form<Record<string, string | number> & { date: string }>({
    title: 'Pesar os filhotes', editing: true, hint: 'Em gramas. Deixe em branco quem não foi pesado.',
    fields: [field('date', 'Data', 'date', ago(0)), ...pups.map((f) => { const w = last(f.id); return field(`g${f.id}`, f.name, 'num?', '', undefined, w ? `antes: ${nf(w.g, 0)} g` : 'em gramas'); })],
    check: (v) => (later(v.date) || v.date < c.parto ? ['date', 'Precisa ficar entre o nascimento e hoje.'] : pups.every((f) => !v[`g${f.id}`]) && [`g${pups[0].id}`, 'Informe ao menos um peso.']),
    save(v) {
      const weighed = pups.filter((f) => v[`g${f.id}`]);
      weighed.forEach((f) => { s.fw = s.fw.filter((w) => !(w.fil === f.id && w.date === v.date)); s.fw.push({ id: uid(), fil: f.id, date: v.date, g: v[`g${f.id}`] as number }); });
      return pl(weighed.length, 'peso anotado', 'pesos anotados');
    },
  });
};

const linhagem: FormBuilder = (s, a) => {
  const p = pet(s, a);
  if (!p) return gone();
  const options = (sex: string): [string, string][] => [['', 'Não informado'], ...s.pets.filter((q) => q.id !== a && q.sp === p.sp && q.sex === sex).map((q): [string, string] => [q.id, q.name]), ['fora', 'Outro, de fora']];
  const current = (k: 'pai' | 'mae') => (pet(s, p[k]) ? p[k] : p[`${k}n`] ? 'fora' : '');
  return form<{ pai: string; pain: string; mae: string; maen: string; ped: string }>({
    title: `Família ${of(p)}`, editing: true, hint: 'Com pai e mãe anotados, o app avisa quando os dois da cruza são parentes.',
    fields: [field('pai', 'Pai', 'sel', current('pai'), options('Macho')), field('pain', 'Nome do pai', 'text?', p.pain), field('mae', 'Mãe', 'sel', current('mae'), options('Fêmea')), field('maen', 'Nome da mãe', 'text?', p.maen), field('ped', 'Número do pedigree', 'text?', p.ped)],
    show: (get) => ({ pain: get('pai') === 'fora', maen: get('mae') === 'fora' }),
    save(v) { for (const k of ['pai', 'mae'] as const) { const out = v[k] === 'fora'; p[`${k}n`] = out ? v[`${k}n`] : ''; p[k] = out ? '' : v[k]; } p.ped = v.ped; return 'Família salva'; },
  });
};

export const BREEDING = { cio, cruza, conf, parto, filhote, pesof, linhagem };
