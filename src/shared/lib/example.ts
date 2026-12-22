import { markDone, tasks } from './care';
import { emptyState } from './clean';
import { ago, at, day, iso } from './dates';
import { freeze } from './money';
import { uid } from './text';
import type { Buy, Pet, State, Vax, VaxKind, Visit } from './types';

/** The example house, always relative to today. Every name, phone and price here is made up. */
const VET = 'Dra. Lívia', CLINIC = 'Clínica Bem-te-vi';
const PRICE: Record<string, number> = { 'Quádrupla (V4)': 110, Antirrábica: 70, V10: 95, 'Vermífugo comprimido': 28, 'Antipulgas mastigável': 85 };
const ahead = (n: number) => iso(day(n));

const PETS: Pet[] = [
  { id: 'mingau', name: 'Mingau', sp: 'gato', breed: 'Sem raça definida', sex: 'Macho', fur: '#e8a55b', pat: 'tigrado', col: '#84c8fd', cast: 'Sim', chip: '', rg: '', al: '', cli: 'cl1',
    j: { come: 'Só ração. Não divide o pote com a Frida.', medo: 'Aspirador e visita que chega fazendo barulho. Some debaixo da cama.', social: 'Vem sozinho pedir carinho. Não gosta de colo.', remj: 'Aceita o comprimido escondido no sachê.', dorme: 'Em cima do guarda-roupa.', emerg: '' } },
  { id: 'frida', name: 'Frida', sp: 'gato', breed: 'Sem raça definida', sex: 'Fêmea', fur: '#33363b', pat: 'branco', col: '#e3b3c9', cast: 'Sim', chip: '', rg: '', al: 'Frango', cli: 'cl1',
    j: { come: 'Nada com frango: dá coceira.', medo: 'Foguete. Deixar a porta do quarto aberta.', social: 'Desconfiada no começo. Deixe ela chegar perto primeiro.', remj: 'Precisa de duas pessoas: uma segura na toalha.', dorme: 'Na caixa de papelão do corredor.', emerg: 'Se coçar o ouvido sem parar, ligar para a Dra. Lívia.' } },
  { id: 'pacoca', name: 'Paçoca', sp: 'cachorro', breed: 'Vira-lata caramelo', sex: 'Fêmea', fur: '#c98a4b', pat: 'liso', col: '#ffd45c', cast: 'Sim', chip: '', rg: '', al: '', cli: 'cl1',
    j: { come: 'Fica pedindo na mesa, mas não pode.', medo: 'Moto. Atravessar com a guia curta.', social: 'Adora gente. Com cachorro maior, late primeiro.', remj: 'Come com um pedaço de banana.', dorme: 'No tapete da sala.', emerg: '' } },
];
/** pet, kind, name, days ago, days until the next ('' for doses already replaced), lot */
const DOSES: [string, VaxKind, string, number, number | '', string][] = [
  ['mingau', 'vacina', 'Quádrupla (V4)', 210, 155, ''], ['mingau', 'vacina', 'Antirrábica', 210, 155, ''], ['frida', 'vacina', 'Quádrupla (V4)', 90, 275, ''], ['frida', 'vacina', 'Antirrábica', 371, -6, ''],
  ['pacoca', 'vacina', 'V10', 353, 12, ''], ['pacoca', 'vacina', 'Antirrábica', 120, 245, ''], ['mingau', 'vermifugo', 'Vermífugo comprimido', 60, 30, ''], ['pacoca', 'antipulga', 'Antipulgas mastigável', 26, 4, ''], ['frida', 'vermifugo', 'Vermífugo comprimido', 60, 30, ''],
  ['mingau', 'vacina', 'Quádrupla (V4)', 575, '', 'A1187'], ['mingau', 'vacina', 'Quádrupla (V4)', 940, '', 'A0932'], ['mingau', 'vacina', 'Antirrábica', 575, '', 'R552'], ['mingau', 'vermifugo', 'Vermífugo comprimido', 150, '', ''],
  ['frida', 'vacina', 'Quádrupla (V4)', 455, '', 'A1240'], ['frida', 'vacina', 'Quádrupla (V4)', 740, '', 'A1101'], ['frida', 'vermifugo', 'Vermífugo comprimido', 150, '', ''],
  ['pacoca', 'vacina', 'V10', 718, '', 'C307'], ['pacoca', 'vacina', 'V10', 1083, '', 'C188'], ['pacoca', 'vacina', 'Antirrábica', 485, '', 'R498'], ['pacoca', 'antipulga', 'Antipulgas mastigável', 56, '', ''],
];
/** pet, days ago, time, kind, reason, notes, done, visit, extras */
const VISITS: [string, number, string, string, string, string, boolean, number | '', number | ''][] = [
  ['pacoca', -9, '14:30', 'Consulta', 'Check-up anual e reforço da V10', '', false, '', ''], ['frida', 5, '10:00', 'Consulta', 'Coceira na orelha', 'Orelha limpa na consulta. Receitou solução otológica.', true, 160, 45],
  ['frida', 210, '10:30', 'Consulta', 'Consulta anual', 'Tudo bem, segundo a veterinária.', true, 150, ''], ['mingau', 210, '09:00', 'Consulta', 'Consulta anual', 'Exame de sangue sem alterações, segundo a veterinária.', true, 150, 120],
  ['pacoca', 163, '16:00', 'Emergência', 'Cortou a pata no passeio', 'Curativo e repouso.', true, 280, 90], ['pacoca', 153, '15:00', 'Retorno', 'Retorno do curativo', 'Cicatrizou bem.', true, 0, ''],
];
function purchases(): Buy[] {
  const stores = ['Pet shop do bairro', 'Loja online', 'Agropecuária'];
  const repeat = (item: string, every: number, last: number, kg: number, price: number, n: number) => Array.from({ length: n }, (_, i): Buy => ({ id: uid(), item, desc: '', pet: '', kg, price: Math.round(price * (1 - i * 0.008) * [1, 0.93, 0.97][i % 3]) - 0.1, store: stores[i % 3], date: ago(last + i * every) }));
  const once = (item: string, desc: string, who: string, price: number, store: string, days: number): Buy => ({ id: uid(), item, desc, pet: who, kg: '', price, store, date: ago(days) });
  return [...repeat('fg', 27, 16, 3, 89, 13), ...repeat('fc', 53, 48, 15, 186, 6), ...repeat('areia', 30, 12, 12, 46, 12),
    once('remedio', 'Solução otológica', 'frida', 48.9, 'Farmácia veterinária', 4), once('outro', 'Arranhador', '', 119.9, 'Loja online', 97), once('outro', 'Banho', 'pacoca', 65, stores[0], 41)];
}
export const isExample = (s: State) => s.pets.some((p) => p.id === 'mingau' && p.name === 'Mingau');

export function example(): State {
  const births: Record<string, number> = { mingau: 1530, frida: 860, pacoca: 2240 };
  const s: State = {
    ...emptyState(), setup: undefined, sand: { pkg: 12, left: 7.5, use: 3 },
    pets: PETS.map((p) => ({ ...p, birth: ago(births[p.id]) })),
    vax: DOSES.map(([who, kind, name, n, next, lot], i): Vax => ({ id: `v${i}`, pet: who, kind, name, date: ago(n), next: next === '' ? '' : ahead(next), vet: kind === 'vacina' ? VET : '', lot, price: next === '' ? '' : PRICE[name] })),
    visits: VISITS.map(([who, n, time, kind, reason, notes, done, cost, extra]): Visit => ({ id: uid(), pet: who, date: ago(n), time, kind, reason, clinic: CLINIC, vet: VET, notes, done, cost, extra, ret: '' })),
    buys: purchases(),
    care: [{ id: 'cpasseio', pet: 'pacoca', name: 'Passeio', times: '07:15, 18:00', every: 1, start: ago(60), how: '20 minutos, com a guia curta perto da rua.' }, { id: 'cbanho', pet: 'pacoca', name: 'Banho', times: '10:00', every: 45, start: ahead(4), how: 'Água morna e xampu dela, que fica no armário do banheiro.' }],
    ills: [], syms: [{ id: 's1', pet: 'frida', kinds: ['Coceira'], date: ago(6), time: '20:10', note: 'Coçando a orelha direita.' }],
    meds: [{ id: uid(), pet: 'frida', name: 'Solução otológica', dose: 'Como na receita', times: '09:00, 21:00', start: ago(4), end: ahead(3) }],
    foods: [{ id: 'fg', name: 'Ração de gato adulto', pkg: 3000, left: 1210 }, { id: 'fc', name: 'Ração de cachorro porte médio', pkg: 15000, left: 1480 }],
    plan: [{ pet: 'mingau', food: 'fg', g: 30, times: '07:30, 19:00' }, { pet: 'frida', food: 'fg', g: 25, times: '07:30, 19:00' }, { pet: 'pacoca', food: 'fc', g: 140, times: '07:00, 18:30' }],
    boxes: [{ id: 'b1', name: 'Caixa da lavanderia', pets: ['mingau', 'frida'], times: '08:00, 20:00', every: 14 }, { id: 'b2', name: 'Caixa do corredor', pets: ['mingau', 'frida'], times: '08:00, 20:00', every: 14 }],
    clin: [{ id: 'cl1', name: CLINIC, tel: '(00) 0000-0001', vet: VET, end: '', h: '' }, { id: 'cl2', name: 'Plantão Coruja 24h', tel: '(00) 0000-0002', vet: '', end: '', h: 'Aberta 24 horas' }],
    w: ([['mingau', [4.9, 5, 5.1, 5.3, 5.2, 5.1]], ['frida', [3.4, 3.6, 3.7, 3.8, 3.8, 3.9]], ['pacoca', [17.2, 17, 16.8, 17.1, 17.4, 17.3]]] as [string, number[]][]).flatMap(([who, kgs]) => kgs.map((kg, i) => ({ id: uid(), pet: who, kg, date: ago((5 - i) * 31 + 3) }))),
  };
  // five days and a bit of routine already recorded, without touching the stock above
  const stock = s.foods.map((f) => f.left);
  for (let n = 5; n >= 0; n--) tasks(s, ago(n)).forEach((t, i) => { const ts = at(ago(n), t.time).getTime(); if (ts < Date.now() - 18e5 && !(n === 0 && i === 2)) markDone(s, t, ts + 4e5); });
  s.foods.forEach((f, i) => { f.left = stock[i]; });
  ([['b1', 4], ['b2', 8]] as const).forEach(([box, n]) => s.log.push({ id: uid(), ts: at(ago(n), '10:00').getTime(), type: 'areia', op: 'troca', box }));
  freeze(s);
  return s;
}

/** A second example, only on request: a dog with heats, a past litter and a pregnancy. Changes `s`. */
export function addBreedingExample(s: State) {
  if (s.pets.some((p) => p.id === 'amora')) return;
  const past = uid(), par = 'Bento, do Sítio Boa Vista', mating = { pet: 'amora', macho: '', par, price: 300, note: '', st: 'sim' as const, prev: '' };
  s.pets.push({ id: 'amora', name: 'Amora', sp: 'cachorro', breed: 'Border collie', sex: 'Fêmea', birth: ago(1500), fur: '#33363b', pat: 'branco', col: '#e4d9ff', cast: 'Não', chip: '', al: '', rg: '', rep: '1', cli: 'cl1', chk: 'geral,vac,exa', maen: 'Lua do Vale', pain: 'Trovão', ped: 'RJ/00000/00' });
  s.cios.push(...([[31, 14], [215, 198], [402, 384]] as const).map(([a, b]) => ({ id: uid(), pet: 'amora', start: ago(a), end: ago(b), note: '' })));
  s.cruz.push({ ...mating, id: past, date: ago(205), date2: ago(203), parto: ago(142), vivos: 4, perd: 0 }, { ...mating, id: uid(), date: ago(23), date2: ago(21), parto: '', vivos: '', perd: '' });
  ([['Pipoca', 'Fêmea', 'fitinha rosa', 'Marina', 310], ['Farofa', 'Macho', 'mancha no olho', 'Seu João', 335], ['Canjica', 'Fêmea', 'toda preta', 'Bia', 298], ['Quindim', 'Macho', 'pata branca', 'Rafael', 342]] as const).forEach(([name, sexo, marca, quem, g]) => {
    const id = uid();
    s.fil.push({ id, cruz: past, name, sexo, marca, dest: 'lar', quem, ddata: ago(20), pid: '' });
    [142, 135, 128].forEach((d, i) => s.fw.push({ id: uid(), fil: id, date: ago(d), g: Math.round(g * (1 + i * 0.85)) }));
  });
}
