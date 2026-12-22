import type { Category } from '@/shared/lib/money';
import { nameOf, type Due, type TodayTask, type Task } from '@/shared/lib/care';
import { lastBox } from '@/shared/lib/care';
import { diff, hhmm, rel, since } from '@/shared/lib/dates';
import { howMuch } from '@/shared/lib/dose';
import type { Entry } from '@/shared/lib/history';
import { by, join, low, plain } from '@/shared/lib/text';
import type { State } from '@/shared/lib/types';
import type { IconName } from '@/shared/ui/Icon';

export const careIcon = (name = ''): IconName => ({ passeio: 'walk', banho: 'drop', 'trocar a agua': 'drop' } as Record<string, IconName>)[plain(name)] ?? 'spark';
const ICONS: Record<Entry['type'], IconName> = { refeicao: 'bowl', remedio: 'pill', areia: 'litter', vacina: 'vac', consulta: 'vet', peso: 'scale', compra: 'bag', sintoma: 'note', foto: 'cam', cria: 'heart', cuidado: 'spark' };
export const iconOf = (t: { type: Entry['type']; name?: string }): IconName => (t.type === 'cuidado' ? careIcon(t.name) : ICONS[t.type]);
export const CATEGORY_ICONS: Record<Category, IconName> = { racao: 'bowl', areia: 'litter', veterinario: 'vet', vacina: 'vac', remedio: 'pill', outro: 'bag', cria: 'heart' };

/** One line, one touch, one verb: [title, detail, hour]. */
export function taskText(s: State, t: TodayTask): [string, string, string] {
  const h = t.late && !t.log ? `era ${t.prev ? 'ontem ' : ''}às ${t.time}` : t.time;
  if (t.type === 'refeicao') {
    const n = by(s.foods, t.food)?.name ?? '', dry = /ração/i.test(n), several = s.plan.filter((p) => p.pet === t.pet).length > 1;
    return [dry || !n ? 'Dar ração' : 'Dar comida', `${t.g} g${n && (!dry || several) ? ` de ${n}` : ''}`, h];
  }
  if (t.type === 'remedio') return [`Dar remédio: ${t.name}`, howMuch({ dose: t.dose, obs: t.how }), h];
  if (t.type === 'cuidado') return [t.name ?? '', t.how ?? '', h];
  const last = t.log ? 0 : lastBox(s, t.box!, 'limpeza');
  return [/^caixa/i.test(t.a) ? `Limpar ${low(t.a)}` : `Limpar caixa: ${t.a}`, last ? `limpa ${since(last)}` : '', h];
}
export const taskSub = (s: State, t: TodayTask) => { const [, detail, h] = taskText(s, t); return join(t.log ? [detail, `feito às ${hhmm(new Date(t.log.ts))}`] : t.box ? [h, detail] : [detail, h]).replace(/^f/, 'F'); };
export const whoIs = (s: State, t: Task) => (t.pet ? `, ${nameOf(s, t.pet)}` : '');

export function dueText(d: Due) {
  const n = diff(d.date);
  if (d.visit) return n < 0 ? `${d.visit.kind}: a data passou ${rel(d.date)}` : `${d.visit.kind} ${rel(d.date)}${d.time ? ` às ${d.time}` : ''}`;
  return n < 0 ? `${d.t} venceu ${rel(d.date)}` : n === 0 ? `${d.t} vence hoje` : `${d.t} vence ${rel(d.date)}`;
}
