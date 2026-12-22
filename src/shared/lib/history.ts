import { matingsOf, partner, pupsText } from './breeding';
import { pet } from './care';
import { at, fd, hhmm, iso } from './dates';
import { part, spend } from './money';
import { brl, cap, join, nf, plain, weight } from './text';
import { VAX_KINDS, type State } from './types';

export type EntryType = 'refeicao' | 'remedio' | 'areia' | 'cuidado' | 'vacina' | 'consulta' | 'peso' | 'compra' | 'sintoma' | 'cria' | 'foto';
export interface Entry {
  id: string; src: 'log' | 'vax' | 'visits' | 'w' | 'buys' | 'syms' | 'cios' | 'cruz' | 'parto' | 'docs'; type: EntryType; pet?: string; name?: string;
  day: string; ts: number; title: string; sub: string; /** daily routine: folded into one line a day */ routine: boolean;
}
export const HISTORY_FILTERS: [string, string][] = [['tudo', 'Tudo'], ['refeicao', 'Comida'], ['areia', 'Areia'], ['remedio', 'Remédios'], ['cuidado', 'Cuidados'], ['vacina', 'Vacinas'], ['consulta', 'Veterinário'], ['sintoma', 'Sintomas'], ['peso', 'Peso'], ['compra', 'Compras'], ['foto', 'Fotos']];

/** Everything that happened, newest first, for one pet or for all, by type and by words. */
export function history(s: State, who = 'all', type = 'tudo', query = ''): Entry[] {
  const one = who !== 'all', on = (id?: string) => !one || who === id, name = (id?: string) => pet(s, id)?.name ?? 'Removido', out: Entry[] = [];
  const noon = (d: string, t = '') => at(d, t || '12:00').getTime(), lead = (id?: string) => (one ? '' : name(id));
  const add = (e: Omit<Entry, 'routine'>) => out.push({ ...e, routine: false });
  s.log.forEach((l) => {
    if (l.box ? one && !l.pets?.includes(who) : !on(l.pet)) return;
    const d = new Date(l.ts);
    const title = l.type === 'refeicao' ? `${one ? 'Comeu' : `${name(l.pet)} comeu`} ${l.g} g` : l.type === 'areia' ? (l.op === 'troca' ? 'Troca completa da areia' : 'Areia limpa') : `${one ? '' : `${name(l.pet)}: `}${l.name}`;
    out.push({ id: l.id, src: 'log', type: l.type, pet: l.pet, name: l.name, day: iso(d), ts: l.ts, title, sub: join([hhmm(d), l.type === 'refeicao' ? l.nm ?? 'comida' : l.nm, l.dose, l.note]), routine: l.op !== 'troca' && !l.note });
  });
  s.vax.filter((v) => on(v.pet)).forEach((v) => add({ id: v.id, src: 'vax', type: 'vacina', pet: v.pet, day: v.date, ts: noon(v.date), title: v.name, sub: join([one ? VAX_KINDS[v.kind] : `${name(v.pet)}, ${VAX_KINDS[v.kind].toLowerCase()}`, v.lot && `lote ${v.lot}`]) }));
  s.visits.filter((v) => v.done && on(v.pet)).forEach((v) => add({ id: v.id, src: 'visits', type: 'consulta', pet: v.pet, day: v.date, ts: noon(v.date, v.time), title: v.reason, sub: join([one ? cap(v.clinic || 'veterinário') : `${name(v.pet)}, ${v.clinic || 'veterinário'}`, v.notes], '. ') }));
  s.w.filter((w) => on(w.pet)).forEach((w) => add({ id: w.id, src: 'w', type: 'peso', pet: w.pet, day: w.date, ts: noon(w.date), title: `Peso: ${weight(w.kg)}`, sub: lead(w.pet) }));
  spend(s).filter((e) => e.src === 'buys' && part(s, e, who)).forEach((e) => add({ id: e.id, src: 'buys', type: 'compra', pet: e.pet, day: e.date, ts: noon(e.date), title: e.name, sub: join([`Compra de ${brl(e.price)}`, e.kg && `${nf(e.kg)} kg`, e.store]) }));
  s.syms.filter((x) => on(x.pet)).forEach((x) => add({ id: x.id, src: 'syms', type: 'sintoma', pet: x.pet, day: x.date, ts: noon(x.date, x.time), title: x.kinds.join(', ') || 'Observação', sub: join([lead(x.pet), x.note], '. ') }));
  s.cios.filter((c) => on(c.pet)).forEach((c) => add({ id: c.id, src: 'cios', type: 'cria', pet: c.pet, day: c.start, ts: noon(c.start), title: 'Cio', sub: join([lead(c.pet), c.note], '. ') }));
  (one ? matingsOf(s, who) : s.cruz).forEach((c) => {
    const id = one ? who : c.pet || c.macho;
    add({ id: c.id, src: 'cruz', type: 'cria', pet: id, day: c.date, ts: noon(c.date), title: `Cruza com ${partner(s, c, id)}`, sub: lead(id) });
    if (c.parto) add({ id: c.id, src: 'parto', type: 'cria', pet: id, day: c.parto, ts: noon(c.parto, '12:01'), title: `Nasceram ${pupsText(c.vivos || 0)}`, sub: lead(id) });
  });
  s.docs.filter((x) => on(x.pet)).forEach((x) => add({ id: x.id, src: 'docs', type: 'foto', pet: x.pet, day: x.date, ts: noon(x.date), title: x.title || x.kind, sub: join([lead(x.pet), x.kind]) }));
  const q = plain(query);
  return out.filter((e) => (type === 'tudo' || e.type === type) && (!q || plain(`${e.title} ${e.sub} ${fd(e.day)}`).includes(q))).sort((a, b) => b.day.localeCompare(a.day) || b.ts - a.ts);
}
