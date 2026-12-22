import { active, due, foodDays, live, pet, round2 } from './care';
import { ago, diff, fd, list, month, monthsFrom, at, rel } from './dates';
import { brl, by, has, pl } from './text';
import type { Buy, Split, State } from './types';

export type Category = 'racao' | 'areia' | 'veterinario' | 'vacina' | 'remedio' | 'outro' | 'cria';
export const CATEGORIES: Record<Category, string> = { racao: 'Ração', areia: 'Areia', veterinario: 'Veterinário', vacina: 'Vacinas, vermes e pulgas', remedio: 'Remédios', outro: 'Outros', cria: 'Cruza e filhotes' };
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
export const isCategory = (x: string): x is Category => Object.hasOwn(CATEGORIES, x);

export interface Expense {
  id: string; src: 'buys' | 'cruz' | 'vax' | 'visits'; /** form that edits it */ form: [string, string];
  date: string; pet: string; food?: string; cat: Category; name: string; split?: Split; kg?: number; price: number; store: string;
}
/** An expense and how much of it belongs to who is being looked at. */
export type Share = Expense & { v: number };

/** Every cost, newest first: purchases, vaccines, visits and matings, each recorded only once in its own place. */
export const spend = (s: State): Expense[] => [
  ...s.buys.map((b): Expense => ({ id: b.id, src: 'buys', form: ['compra', `b:${b.id}`], date: b.date, pet: b.pet, food: by(s.foods, b.item)?.id, cat: isCategory(b.item) ? b.item : 'racao', name: b.desc || b.nm || 'Compra', split: b.split, kg: b.kg || 0, price: b.price, store: b.store ?? '' })),
  ...s.cruz.filter((c) => c.price).map((c): Expense => ({ id: c.id, src: 'cruz', form: ['cruza', `e:${c.id}`], date: c.date, pet: c.pet || c.macho, cat: 'cria', name: 'Cruza', price: c.price as number, store: '' })),
  ...s.vax.filter((v) => has(v.price)).map((v): Expense => ({ id: v.id, src: 'vax', form: ['vacina', `e:${v.id}`], date: v.date, pet: v.pet, cat: 'vacina', name: v.name, price: v.price as number, store: v.vet ?? '' })),
  ...s.visits.filter((v) => v.done).flatMap((v) => ([[v.cost, v.kind || 'Consulta'], [v.extra, 'Exames, curativos e outros']] as const).filter(([x]) => x).map(([x, name]): Expense => ({ id: v.id, src: 'visits', form: ['consulta', v.id], date: v.date, pet: v.pet, cat: 'veterinario', name, price: x as number, store: v.clinic ?? '' }))),
].sort((a, b) => b.date.localeCompare(a.date));

const equal = (ids: string[]): Split => Object.fromEntries(ids.map((id) => [id, 1 / ids.length]));
/** How a cost is shared today: food by how much each one eats, litter among who uses the boxes, the rest equally. */
export function splitOf(s: State, e: { pet?: string; food?: string; item?: string; cat?: string }): Split {
  if (e.pet) return { [e.pet]: 1 };
  const food = e.food ?? by(s.foods, e.item)?.id;
  if (food) {
    const eaters = s.plan.filter((p) => p.food === food && live(s, p.pet)), g = (p: (typeof eaters)[number]) => p.g * list(p.times).length, all = eaters.reduce((a, p) => a + g(p), 0);
    if (all) { const o: Split = {}; eaters.forEach((p) => { o[p.pet] = (o[p.pet] ?? 0) + g(p) / all; }); return o; }
  }
  if (e.cat === 'areia' || e.item === 'areia') { const users = [...new Set(s.boxes.flatMap((b) => b.pets))].filter((id) => live(s, id)); if (users.length) return equal(users); }
  return equal(active(s).map((p) => p.id));
}
/** The past does not change: shares and names are written into each record when it is saved. Changes `s`. */
export function freeze(s: State) {
  s.buys.forEach((b) => { b.split ??= splitOf(s, b); b.nm ??= by(s.foods, b.item)?.name ?? (b.item === 'areia' ? 'Areia' : 'Compra'); });
  s.log.forEach((l) => {
    if (l.food) l.nm ??= by(s.foods, l.food)?.name;
    if (l.type === 'remedio' && l.key) l.dose ??= by(s.meds, l.key.split('|')[2])?.dose;
    if (l.box) { const b = by(s.boxes, l.box); l.nm ??= b?.name; l.pets ??= b ? [...b.pets] : []; }
  });
}
/** The fraction of an expense that belongs to `who` ('all' or a pet id). */
export const part = (s: State, e: Pick<Expense, 'pet' | 'split' | 'food'> & { cat?: string }, who: string) => (who === 'all' ? 1 : e.pet ? Number(e.pet === who) : (e.split ?? splitOf(s, e))[who] ?? 0);
export const sharesOf = (s: State, who: string, all = spend(s)): Share[] => all.map((e) => ({ ...e, v: e.price * part(s, e, who) })).filter((e) => e.v > 0);
export const total = (all: Share[]) => all.reduce((a, e) => a + e.v, 0);
export const lastPrice = (s: State, cat: Category, name: string) => spend(s).find((e) => e.cat === cat && e.name === name);
export const unitPrice = (e: Expense) => (e.kg ? e.price / e.kg : e.price);

export type Period = 'mes' | '3' | '12' | 'ano' | 'tudo';
export const PERIODS: Record<Period, string> = { mes: 'Este mês', 3: '3 meses', 12: '12 meses', ano: 'Este ano', tudo: 'Tudo' };
export const PERIOD_KEYS: Period[] = ['mes', '3', '12', 'ano', 'tudo'];

/** Everything the money screens show for one pet, or for the whole house, in a period. */
export function costReport(s: State, who: string, per: Period) {
  const all = spend(s), t0 = ago(0);
  const from = per === 'mes' ? `${month(0)}-01` : per === 'ano' ? `${t0.slice(0, 4)}-01-01` : per === 'tudo' ? all.at(-1)?.date ?? t0 : `${month(Number(per) - 1)}-01`;
  const items = sharesOf(s, who, all.filter((e) => e.date >= from));
  const pets = s.pets.filter((p) => (who === 'all' || who === p.id) && (!p.arq || items.some((e) => part(s, e, p.id) > 0)));
  const cats = CATEGORY_KEYS.filter((k) => items.some((e) => e.cat === k)), of = (cat?: Category) => items.filter((e) => !cat || e.cat === cat);
  const value = (id: string, cat?: Category) => total(sharesOf(s, id, of(cat)));
  const rows = pets.map((p) => ({ p, t: value(p.id) })).sort((a, b) => b.t - a.t);
  /** What belongs to nobody: purchases without anyone to share them. */
  const rest = (cat?: Category) => total(of(cat)) - rows.reduce((a, r) => a + value(r.p.id, cat), 0);
  const months = monthsFrom(from), first = items.at(-1)?.date, seen = first ? Math.min(months, monthsFrom(first)) : 0, sum = total(items);
  return { items, from, cats, value, rows, rest, total: sum, average: seen > 1 ? sum / seen : 0, all: who === 'all' };
}
export type CostReport = ReturnType<typeof costReport>;
export const whoPaid = (s: State, e: Expense) => (e.pet ? pet(s, e.pet)?.name ?? 'Bicho removido' : s.pets.filter((p) => (e.split?.[p.id] ?? 0) > 0).map((p) => p.name).join(', ') || 'Casa');

export interface Forecast { name: string; when: string; price?: number; days: number }
/** Next 30 days, at the last price paid. */
export function forecast(s: State, who: string): Forecast[] {
  const out: Forecast[] = [], times = (p: number | undefined, k: number) => (p === undefined ? undefined : p * k);
  const sand = s.boxes.filter((b) => !b.pets.length || b.pets.some((id) => live(s, id))).reduce((a, b) => a + s.sand.use / b.every, 0);
  s.foods.forEach((f) => { const d = foodDays(s, f) ?? 99, k = part(s, { pet: '', food: f.id }, who); if (d <= 30 && k) out.push({ name: f.name, when: `acaba em ${pl(d, 'dia', 'dias')}`, price: times(spend(s).find((e) => e.food === f.id)?.price, k), days: d }); });
  const k = part(s, { pet: '', cat: 'areia' }, who);
  if (sand && !s.sand.off && s.sand.left / sand <= 30 && k) { const d = Math.floor(s.sand.left / sand); out.push({ name: 'Areia', when: `acaba em ${pl(d, 'dia', 'dias')}`, price: times(lastPrice(s, 'areia', 'Areia')?.price, k), days: d }); }
  due(s).filter((d) => (who === 'all' || d.pet === who) && diff(d.date) <= 30).forEach((d) => {
    const kind = d.visit?.kind || 'Consulta', price = d.visit ? lastPrice(s, 'veterinario', kind)?.price : has(d.vax?.price) ? d.vax?.price : undefined;
    out.push({ name: `${d.visit ? kind : d.t}: ${pet(s, d.pet)!.name}`, when: diff(d.date) < 0 ? 'atrasada' : rel(d.date), price: price, days: diff(d.date) });
  });
  return out.sort((a, b) => a.days - b.days);
}

/** Adds (k = 1) or removes (k = -1) a purchase from the stock. Changes `s`. */
export function stock(s: State, b: Pick<Buy, 'item' | 'kg'>, k: 1 | -1) {
  const f = by(s.foods, b.item), kg = (b.kg || 0) * k;
  if (f) { f.left = Math.max(0, f.left + kg * 1000); f.pkg = Math.max(f.pkg, f.left); return; }
  if (b.item !== 'areia') return;
  if (k > 0) delete s.sand.off;
  s.sand.left = Math.max(0, round2(s.sand.left + kg));
  s.sand.pkg = Math.max(s.sand.pkg, s.sand.left);
}

/** Report as plain text, to paste in a message. */
export function costText(s: State, who: string, per: Period) {
  const r = costReport(s, who, per), day = (e: Expense) => at(e.date).toLocaleDateString('pt-BR');
  return [`Gastos: ${r.all ? 'Todos os bichos' : pet(s, who)?.name}`, `De ${fd(r.from)} a ${fd(ago(0))}`, `Total: ${brl(r.total)}`,
    ...(r.all ? ['', 'Por bicho', ...r.rows.map((x) => `- ${x.p.name}: ${brl(x.t)}`)] : []),
    '', 'Por tipo', ...r.cats.map((k) => `- ${CATEGORIES[k]}: ${brl(total(r.items.filter((e) => e.cat === k)))}`),
    '', 'Lançamentos', ...r.items.map((e) => `- ${day(e)}, ${e.name}, ${whoPaid(s, e)}: ${brl(e.v)}`)].join('\n');
}
/** Rows for a spreadsheet. A cell that would start a formula gets a quote in front. */
export function costSheet(s: State, who: string, per: Period): string[][] {
  const r = costReport(s, who, per), safe = (x: string) => (/^[=+\-@]/.test(x) ? `'${x}` : x), money = (n: number) => n.toFixed(2).replace('.', ',');
  return [['Data', 'Item', 'Categoria', 'Bicho', 'Local', 'Valor pago', r.all ? 'Valor' : `Parte de ${pet(s, who)?.name}`],
    ...r.items.map((e) => [at(e.date).toLocaleDateString('pt-BR'), safe(e.name), CATEGORIES[e.cat], safe(whoPaid(s, e)), safe(e.store), money(e.price), money(e.v)])].map((row) => row.map((x) => x.replace(/[\t\n\r]/g, ' ')));
}
