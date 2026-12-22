import { ago, at, between, day, diff, hhmm, iso, list, parseTimes } from './dates';
import { by, plain, uid } from './text';
import type { Food, Log, LogType, Med, State, Vax, VaxKind, Visit } from './types';

export const pet = (s: State, id?: string) => by(s.pets, id);
/** The pet, only while it is not archived. */
export const live = (s: State, id?: string) => { const p = pet(s, id); return p && !p.arq ? p : undefined; };
export const active = (s: State) => s.pets.filter((p) => !p.arq);
export const nameOf = (s: State, id?: string) => pet(s, id)?.name ?? 'Removido';

export interface Task {
  /** day|kind|owner|time: ties a record to the care it fulfils */ key: string;
  type: LogType; time: string; /** who or where */ a: string;
  pet?: string; food?: string; g?: number; name?: string; dose?: string; op?: string; box?: string; how?: string;
}
export interface TodayTask extends Task { log?: Log; /** left from an earlier shift */ late?: boolean; /** belongs to a shift still to come */ later?: boolean; /** from last night, shown until 4 am */ prev?: boolean }

export const usedOn = (m: Pick<Med, 'start' | 'end'>, d: string) => (!m.start || m.start <= d) && (!m.end || m.end >= d);

/** Every care of a day, from the routine plus what was already recorded for it. */
export function tasks(s: State, d: string): Task[] {
  const out: Task[] = [], logs = s.log.filter((l) => l.key?.startsWith(`${d}|`));
  const add = (x: { desde?: number }, t: Task) => {
    const before = x.desde && at(d, t.time).getTime() < x.desde;
    if (!before || logs.some((l) => l.key === t.key)) out.push(t);
  };
  s.plan.filter((p) => live(s, p.pet)).forEach((p) => list(p.times).forEach((time) =>
    add(p, { key: `${d}|f|${p.pet}|${time}`, type: 'refeicao', pet: p.pet, food: p.food, g: p.g, time, a: nameOf(s, p.pet) })));
  s.meds.filter((m) => live(s, m.pet) && usedOn(m, d)).forEach((m) => list(m.times).forEach((time) =>
    add(m, { key: `${d}|m|${m.id}|${time}`, type: 'remedio', pet: m.pet, name: m.name, dose: m.dose, how: m.obs, time, a: nameOf(s, m.pet) })));
  s.boxes.filter((b) => !b.pets.length || b.pets.some((id) => live(s, id))).forEach((b) => list(b.times).forEach((time) =>
    add(b, { key: `${d}|b|${b.id}|${time}`, type: 'areia', op: 'limpeza', box: b.id, time, a: b.name })));
  s.care.filter((c) => live(s, c.pet) && (!c.start || c.start <= d)).forEach((c) => {
    const make = (time: string) => add(c, { key: `${d}|c|${c.id}|${time}`, type: 'cuidado', how: c.how, pet: c.pet, name: c.name, time, a: nameOf(s, c.pet) });
    const every = c.every || 1, times = list(c.times);
    if (every === 1) { times.forEach(make); return; }
    // every so many days: counts from the last time it was done, and stays pending until someone does it
    const last = s.log.filter((l) => l.type === 'cuidado' && l.pet === c.pet && l.name === c.name).map((l) => iso(new Date(l.ts))).filter((x) => x < d).sort().at(-1);
    if (times[0] && (!last || between(last, d) >= every)) make(times[0]);
  });
  // what was recorded wins over the routine: the past is shown as it was
  logs.filter((l) => !l.pet || live(s, l.pet)).forEach((l) => {
    const i = out.findIndex((t) => t.key === l.key);
    const t: Task = { key: l.key!, type: l.type, op: l.op, box: l.box, pet: l.pet, food: l.food, g: l.g, name: l.name, dose: l.dose, time: l.key!.split('|')[3], a: l.pet ? nameOf(s, l.pet) : l.nm ?? 'Caixa' };
    if (i < 0) out.push(t); else if (l.type !== 'areia') out[i] = t;
  });
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

/** 0 morning, 1 afternoon, 2 night. */
export const shiftOf = (t: string) => (Number(t.slice(0, 2)) < 12 ? 0 : Number(t.slice(0, 2)) < 18 ? 1 : 2);
/** Until 4 am the night before is still going on. */
const smallHours = () => new Date().getHours() < 4;

/** Today's care. Between midnight and 4 am, last night's leftovers come first. */
export function today(s: State): TodayTask[] {
  const now = shiftOf(hhmm(new Date())), logOf = (k: string) => s.log.find((l) => l.key === k);
  const night = smallHours() ? tasks(s, ago(1)).filter((t) => shiftOf(t.time) === 2).map((t) => ({ ...t, log: logOf(t.key), late: true, prev: true })).filter((t) => !t.log || iso(new Date(t.log.ts)) === ago(0)) : [];
  return [...night, ...tasks(s, ago(0)).map((t) => ({ ...t, log: logOf(t.key), late: shiftOf(t.time) < now, later: shiftOf(t.time) > now }))];
}
export const pending = (t: TodayTask) => !t.log && !t.later;
/** First care of tomorrow: a routine created after its hours already shows up. */
export const tomorrow = (s: State, id: string) => tasks(s, iso(day(1))).find((t) => t.pet === id);
/** What was left yesterday, except the night that Today still shows. */
export const yesterday = (s: State): TodayTask[] => (s.skip === ago(1) ? [] : tasks(s, ago(1)).filter((t) => !s.log.some((l) => l.key === t.key) && !(smallHours() && shiftOf(t.time) === 2)));

export interface Due { pet: string; date: string; t: string; k: VaxKind | 'consulta'; time?: string; vax?: Vax; visit?: Visit }
/** The latest dose of each vaccine of each pet. */
export function currentDoses(s: State): Vax[] {
  const m = new Map<string, Vax>();
  s.vax.forEach((v) => { const k = v.pet + v.kind + plain(v.name), c = m.get(k); if (!c || c.date <= v.date) m.set(k, v); });
  return [...m.values()];
}
export const due = (s: State): Due[] => [
  ...currentDoses(s).filter((v) => v.next && live(s, v.pet)).map((v): Due => ({ pet: v.pet, date: v.next, t: v.name, k: v.kind, vax: v })),
  ...s.visits.filter((v) => !v.done && live(s, v.pet)).map((v): Due => ({ pet: v.pet, date: v.date, t: v.reason, k: 'consulta', time: v.time, visit: v })),
].sort((a, b) => a.date.localeCompare(b.date));
export const overdue = (s: State, id: string) => due(s).filter((d) => d.pet === id && diff(d.date) < 0);
export const visitsToday = (s: State, id: string) => due(s).filter((d) => d.pet === id && d.k === 'consulta' && diff(d.date) === 0);
export const urgent = (s: State, id: string) => [...visitsToday(s, id), ...overdue(s, id)];
export const soon = (s: State, id: string) => due(s).find((d) => d.pet === id && diff(d.date) >= 0 && diff(d.date) <= (s.rem.dias || 7));
/** Everything done for now and nothing overdue: the portrait closes its eyes. */
export const calm = (s: State, id: string, all = today(s)) => { const mine = all.filter((t) => t.pet === id); return !!live(s, id) && mine.length > 0 && !mine.some(pending) && !overdue(s, id).length; };

/** Last time a box was cleaned; a full change also counts as cleaning. */
export const lastBox = (s: State, box: string, op: 'limpeza' | 'troca') => Math.max(0, ...s.log.filter((l) => l.box === box && (l.op === op || (op === 'limpeza' && l.op === 'troca'))).map((l) => l.ts));
export const lastCare = (s: State, id: string, name: string) => Math.max(0, ...s.log.filter((l) => l.type === 'cuidado' && l.pet === id && plain(l.name ?? '') === plain(name)).map((l) => l.ts));
/** Grams of this food eaten per day by the pets at home. */
export const perDay = (s: State, f: Pick<Food, 'id'>) => s.plan.filter((p) => p.food === f.id && live(s, p.pet)).reduce((a, p) => a + p.g * list(p.times).length, 0);
export const foodDays = (s: State, f: Food) => { const u = perDay(s, f); return u ? Math.floor(f.left / u) : null; };

/** The pending care that a loose record fulfils: same shift of today, or last night during the small hours. */
export function match(s: State, type: LogType, ts: number, ok: (t: TodayTask) => boolean): TodayTask | undefined {
  const d = new Date(ts), on = (t: Task) => t.key.split('|')[0], gap = (t: Task) => Math.abs(at(on(t), t.time).getTime() - ts);
  const fits = (t: TodayTask) => (on(t) === iso(d) && shiftOf(t.time) === shiftOf(hhmm(d))) || (t.prev && ((on(t) === iso(d) && shiftOf(hhmm(d)) === 2) || (iso(d) === ago(0) && d.getHours() < 4)));
  return today(s).filter((t) => t.type === type && !t.log && ok(t) && fits(t)).sort((a, b) => gap(a) - gap(b))[0];
}

/** Records a care and takes the food from the stock. Changes `s`. */
export function markDone(s: State, t: Task, ts: number) {
  const { key, type, pet: who, food, g, name, dose, op, box } = t, f = by(s.foods, food), l: Log = { id: uid(), ts, key, type, pet: who, food, g, name, dose, op, box };
  if (f) { l.used = Math.min(f.left, g ?? 0); f.left -= l.used; }
  s.log.push(l);
}
/** Gives back to the stock what a record had taken. */
export function giveBack(s: State, l: Log) {
  const f = by(s.foods, l.food);
  if (f) f.left += l.used ?? l.g ?? 0;
  if (l.op === 'troca') s.sand.left = round2(s.sand.left + (l.used ?? 0));
}
export const round2 = (n: number) => Number(n.toFixed(2));
/** After a correction made by the person, ties the record to the care it now fulfils, if any. */
export function rekey(s: State, l: Log, ok: (t: TodayTask) => boolean) {
  delete l.key;
  const day1 = iso(new Date(l.ts)) === ago(1), hour = hhmm(new Date(l.ts));
  const t = match(s, l.type, l.ts, ok) ?? (day1 ? yesterday(s).find((x) => x.type === l.type && ok(x) && shiftOf(x.time) === shiftOf(hour)) : undefined);
  if (t) l.key = t.key;
}
/** Records a cleaning or a full change of a box. Returns the care it fulfilled. */
export function cleanBox(s: State, box: string, op: string, ts: number, note = ''): string {
  const used = op === 'troca' ? Math.min(s.sand.left, s.sand.use) : 0, t = op === 'limpeza' ? match(s, 'areia', ts, (x) => x.box === box) : undefined;
  s.log.push({ id: uid(), ts, type: 'areia', op, box, note, used, ...(t && { key: t.key }) });
  s.sand.left = round2(s.sand.left - used);
  return op === 'troca' ? 'Troca completa registrada' : t ? `Limpeza registrada. A das ${t.time} ficou feita em Hoje` : 'Limpeza registrada';
}
export const normalTimes = (text: string) => parseTimes(text)?.join(', ') ?? null;
