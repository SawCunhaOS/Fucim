import { currentDoses } from './care';
import { and, cap, gen, plain } from './text';
import { diff, fd, list, rel } from './dates';
import type { Pet, Species, State } from './types';

export const WATER = 'Trocar a água', PLAY = 'Brincadeira';
const cares = (s: State, id: string, what: RegExp) => s.care.filter((c) => c.pet === id && what.test(plain(c.name)));
export const hasWater = (s: State, id: string) => cares(s, id, /\bagua\b/).length > 0;
export const hasPlay = (s: State, id: string) => cares(s, id, /brinca/).length > 0;

/** `f`: opens the form that records it. `ok` false only means nothing was written yet, never that the pet is not well cared for. */
export interface Fact { title: string; text: string; ok: boolean; late?: boolean; f?: [string, string] }
export interface Tick { k: string; title: string; hint: string }
export interface Freedom { k: string; title: string; facts: Fact[]; ticks: Tick[] }

const NATURAL: Record<Species, Tick[]> = {
  gato: [{ k: 'alto', title: 'Lugar alto para subir', hint: 'Prateleira, nicho ou casinha para escalar' }, { k: 'arranha', title: 'Onde arranhar', hint: 'Arranhador firme' }],
  cachorro: [{ k: 'cheira', title: 'Tempo para cheirar', hint: 'No passeio ou com petisco escondido' }, { k: 'roer', title: 'O que roer', hint: 'Brinquedo próprio para ele' }],
  coelho: [{ k: 'toca', title: 'Toca para se esconder', hint: 'Com espaço para correr perto' }, { k: 'roer', title: 'O que roer', hint: 'Feno e brinquedo próprio' }],
  ave: [{ k: 'poleiro', title: 'Poleiros diferentes', hint: 'Altos, baixos, finos e grossos' }, { k: 'voar', title: 'Espaço para abrir as asas', hint: '' }],
  outro: [{ k: 'explora', title: 'Espaço para explorar', hint: 'Do jeito da espécie dele' }],
};
export const TICKS = ['cama', 'abrigo', 'alto', 'arranha', 'cheira', 'roer', 'toca', 'poleiro', 'voar', 'explora', 'canto', 'companhia'];
export const ticked = (p: Pet) => (p.be ?? '').split(',').filter(Boolean);

/** The five freedoms of animal welfare, with what is already written in the app. No score: it is a reminder, not a judgement. */
export function freedoms(s: State, p: Pet): Freedom[] {
  const id = p.id, plan = s.plan.filter((x) => x.pet === id), when = (c: { every: number; times: string }) => `${c.every > 1 ? `A cada ${c.every} dias` : 'Todo dia'}, às ${and(list(c.times))}`;
  const routine = (title: string, what: RegExp, name: string, none: string): Fact => { const c = cares(s, id, what)[0]; return c ? { title, text: when(c), ok: true, f: ['rotina', c.id] } : { title, text: none, ok: false, f: ['rotina', `p:${id}:${name}`] }; };
  const doses = currentDoses(s).filter((v) => v.pet === id);
  const dose = (title: string, kind: string): Fact => {
    const all = doses.filter((v) => v.kind === kind), next = all.filter((v) => v.next).sort((a, b) => a.next.localeCompare(b.next))[0], late = !!next && diff(next.next) < 0;
    return { title, late, ok: all.length > 0, text: !all.length ? 'Nada anotado' : !next ? 'Sem próxima data' : `${next.name}: ${late ? 'venceu' : 'próxima'} ${rel(next.next)}`, f: ['vacina', next ? (late ? `v:${next.id}` : `e:${next.id}`) : `p:${id}:${kind}`] };
  };
  const visit = s.visits.filter((v) => v.pet === id && v.done).sort((a, b) => b.date.localeCompare(a.date))[0], it = gen(p, 'dela', 'dele', 'dele'), parasites = p.sp === 'gato' || p.sp === 'cachorro' || p.sp === 'coelho';
  return [
    { k: 'fome', title: 'Livre de fome e sede', ticks: [], facts: [
      { title: 'Comida', ok: plan.length > 0, text: plan.length ? cap(plan.map((x) => `às ${and(list(x.times))}`).join('; ')) : 'Sem horários', f: ['plano', id] }, routine('Água', /\bagua\b/, WATER, 'Sem lembrete de trocar')] },
    { k: 'conforto', title: 'Livre de desconforto', facts: [], ticks: [{ k: 'cama', title: 'Cama ou canto macio', hint: `Só ${it}, longe de barulho` }, { k: 'abrigo', title: 'Abrigo', hint: 'Protegido de chuva, sol forte e frio' }] },
    { k: 'dor', title: 'Livre de dor e doença', ticks: [], facts: [
      dose('Vacinas', 'vacina'), ...(parasites ? [dose('Remédio de verme', 'vermifugo'), dose('Remédio de pulga e carrapato', 'antipulga')] : []), { title: 'Veterinário', ok: !!visit, text: visit ? `Última ida em ${fd(visit.date)}` : 'Nenhuma ida anotada', f: ['consulta', `d:${id}`] }] },
    { k: 'natural', title: 'Livre para ser bicho', ticks: NATURAL[p.sp], facts: [
      ...(p.sp === 'cachorro' ? [routine('Passeio', /passe/, 'Passeio', 'Sem horário')] : []), routine('Brincadeira', /brinca/, PLAY, 'Sem horário')] },
    { k: 'medo', title: 'Livre de medo e estresse', ticks: [{ k: 'canto', title: 'Lugar calmo para se esconder', hint: 'Onde ninguém incomoda' }, { k: 'companhia', title: 'Companhia todo dia', hint: 'Tempo com quem gosta' }],
      facts: [{ title: 'Medos', ok: !!p.j?.medo, text: p.j?.medo || 'Nada anotado', f: ['jeito', id] }] },
  ];
}

const TALK = 'castracao';
export const CAST_REASON = 'Conversar sobre castração';
/** The gentle nudge about neutering: only for who could benefit, never for who follows breeding, and it can be dismissed for good. */
export const showCast = (s: State, p: Pet) => !p.arq && p.cast !== 'Sim' && !p.rep && !p.nc && ['gato', 'cachorro', 'coelho'].includes(p.sp) && !s.visits.some((v) => v.pet === p.id && !v.done && plain(v.reason).includes(TALK));
