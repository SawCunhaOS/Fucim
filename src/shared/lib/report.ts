import { breedingReport } from './breeding';
import { usedOn } from './care';
import { clinicOf } from './clinics';
import { age, ago, fd, list } from './dates';
import { ILL_SOURCE, forLife, illReport, illsOf } from './diseases';
import { howMuch } from './dose';
import { by, gen, join, weight } from './text';
import { JEITO, SPECIES, type Pet, type State } from './types';

export const castText = (p: Pet) => ({ Sim: 'Feita', Não: 'Não feita' })[p.cast ?? ''] ?? '';
/** What was told about the pet's ways: [title, text]. */
export const waysOf = (p: Pet): [string, string][] => JEITO.flatMap(([k, t]) => (p.j?.[k] ? [[t, p.j[k]] as [string, string]] : []));

export interface VetReport { id: [string, string][]; /** marked diseases, in a table of their own */ ills: string[][]; sections: { title: string; rows: string[][] }[] }
/** One page for the vet, the hotel or who will take care of the pet: only what the person recorded. */
export function vetReport(s: State, p: Pet): VetReport {
  const mine = (x: { pet: string }) => x.pet === p.id, newest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date), t = ago(0), hours = (x: string) => `Às ${list(x).join(' e ')}`;
  const doses = (ok: (kind: string) => boolean) => s.vax.filter((v) => mine(v) && ok(v.kind)).sort(newest).map((v) => [v.name, fd(v.date), v.next ? `Próxima: ${fd(v.next)}` : '']);
  const booked = s.visits.filter((v) => mine(v) && !v.done && v.date >= t).sort((a, b) => a.date.localeCompare(b.date)).map((v) => [v.reason, fd(v.date) + (v.time ? ` às ${v.time}` : ''), v.clinic ?? '']);
  const ways = waysOf(p), c = clinicOf(s, p.id), ills = illsOf(s, p.id), life = forLife(s, p.id);
  return {
    id: [['Espécie', SPECIES[p.sp]], ['Raça', p.breed || 'Não informada'], ['Sexo', p.sex || 'Não informado'], ['Idade', age(p.birth) || 'Não informada'], ['Castração', castText(p) || 'Não informada'],
      ['Microchip', p.chip || 'Não informado'], ['RG Animal', p.rg || 'Não informado'], ['Alergias', p.al || 'Nenhuma informada'], ...(life.length ? [['Doença sem cura', life.map((x) => x.tec || x.name).join(', ')] as [string, string]] : []), ['Clínica', c ? join([c.name, c.tel]) : 'Não informada']],
    ills: ills.map(illReport),
    sections: [
      ...(booked.length ? [{ title: 'Consulta marcada', rows: booked }] : []),
      { title: 'Sintomas anotados', rows: s.syms.filter(mine).sort(newest).slice(0, 10).map((x) => [x.kinds.join(', ') || 'Observação', fd(x.date), x.note ?? '']) },
      { title: 'Vacinas', rows: doses((k) => k === 'vacina') }, { title: 'Vermífugo e antipulgas', rows: doses((k) => k !== 'vacina') },
      { title: 'Remédios em uso', rows: s.meds.filter((x) => mine(x) && usedOn(x, t)).map((x) => [x.name, howMuch(x), hours(x.times)]) },
      { title: 'Consultas', rows: s.visits.filter((v) => mine(v) && v.done).sort(newest).map((v) => [v.reason, fd(v.date), v.notes ?? '']) },
      { title: 'Peso', rows: s.w.filter(mine).sort(newest).slice(0, 6).map((w) => [fd(w.date), weight(w.kg)]) },
      ...(ways.length ? [{ title: `O jeito ${gen(p, 'dela', 'dele', 'dele')}`, rows: ways }] : []),
      ...(p.rep ? [{ title: 'Reprodução', rows: breedingReport(s, p) }] : []),
      { title: 'Alimentação', rows: s.plan.filter(mine).map((x) => [by(s.foods, x.food)?.name ?? 'Comida', `${x.g} g`, hours(x.times)]) },
      { title: 'Outros cuidados', rows: s.care.filter(mine).map((x) => [x.name, x.every > 1 ? `A cada ${x.every} dias` : 'Todo dia', x.how ?? '']) },
    ],
  };
}
export const vetReportText = (s: State, p: Pet) => { const r = vetReport(s, p); return [p.name, ...r.id.map((x) => x.join(': ')), ...(r.ills.length ? ['', 'Histórico de doenças', ILL_SOURCE, ...r.ills.map((x) => `- ${join(x, '. ')}`)] : []), ...r.sections.flatMap(({ title, rows }) => ['', title, ...(rows.length ? rows.map((x) => `- ${join(x)}`) : ['Sem registros.'])])].join('\n'); };
