import { ago, isDay, list } from './dates';
import { PDF } from './download';
import { TICKS } from './welfare';
import { CARD, COATS, FUR, JEITO, LISTS, SPECIES, VAX_KINDS, type ListName, type State } from './types';

type Row = Record<string, unknown>;
const isObject = (x: unknown): x is Row => typeof x === 'object' && x !== null && !Array.isArray(x);
const text = (x: unknown) => (typeof x === 'string' ? x.slice(0, 2000) : typeof x === 'number' || typeof x === 'boolean' ? String(x) : '');
const amount = (x: unknown): number | '' => (x === '' || x == null || !Number.isFinite(Number(x)) ? '' : Math.max(0, Number(x)));
const isId = (x: unknown): x is string => typeof x === 'string' && /^\w{1,40}$/.test(x);
const hour = (x: unknown) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(text(x)) ? text(x) : '');
const color = (x: unknown, other: string) => (/^#[0-9a-f]{6}$/i.test(text(x)) ? text(x) : other);
const isImage = (x: unknown) => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x);
/** Looks for a wrong character instead of matching the whole file, which may have millions of them. */
const isPdf = (x: unknown) => typeof x === 'string' && x.length > PDF.length && x.startsWith(PDF) && !/[^\w+/=]/.test(x.slice(PDF.length));
const oneOf = (all: readonly string[], x: unknown, other: string) => (all.includes(text(x)) ? text(x) : other);
const texts = (x: unknown) => (Array.isArray(x) ? x.map(text) : []);

/** Card colours from the first prototypes, now easier to tell apart. */
const OLD_COLORS: Record<string, string> = { '#a9d8ee': '#84c8fd', '#f7b7a3': '#fbaf78', '#b9e3b4': '#aaeec0', '#d9c5f0': '#e4d9ff', '#d3c5f2': '#e4d9ff', '#f4c6d9': '#e3b3c9' };
/** The only fields that may hold something other than plain text, number or yes/no. */
const NESTED = ['pets', 'split', 'kinds', 'prev', 'j'];

export const emptyState = (): State => ({
  v: 1, pets: [], vax: [], visits: [], meds: [], foods: [], plan: [], boxes: [], w: [], log: [], care: [], syms: [], ills: [], docs: [], clin: [], cios: [], cruz: [], fil: [], fw: [], buys: [],
  sand: { pkg: 12, left: 0, use: 3, off: true }, rem: { refeicao: true, areia: true, remedio: true, saude: true, dias: 7 }, setup: { dis: [] },
});

/**
 * Saved data and backups come from outside: every field that reaches a colour, an image, a date or a sum is checked first.
 * Null when it is not a Fucim state at all. Every new field in types.ts must also pass here.
 */
export function clean(raw: unknown): State | null {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { return null; } }
  if (!isObject(raw) || raw.v !== 1 || !Array.isArray(raw.pets) || LISTS.some((k) => (raw)[k] != null && !Array.isArray((raw)[k]))) return null;
  const src = raw, out = {} as Record<ListName, Row[]>, pets = new Set<string>();
  const own = (o: Row) => pets.has(text(o.pet));
  /** Copies the plain fields of each row, then lets `keep` fix them and decide. */
  const take = (k: ListName, keep: (o: Row) => boolean) => {
    const seen = new Set<string>();
    out[k] = ((src[k] ?? []) as unknown[]).filter(isObject)
      .filter((o) => k === 'plan' || (isId(o.id) && !seen.has(o.id) && !!seen.add(o.id)))
      .map((o) => Object.fromEntries(Object.entries(o).filter(([q, v]) => v != null && (typeof v !== 'object' || NESTED.includes(q))).map(([q, v]) => [q, typeof v === 'string' && q !== 'img' ? text(v) : v])))
      .filter(keep);
  };
  const days = (o: Row, ...ks: string[]) => ks.forEach((k) => { if (o[k] != null && !isDay(o[k])) o[k] = ''; });
  const amounts = (o: Row, ...ks: string[]) => ks.forEach((k) => { o[k] = amount(o[k]); });
  const strings = (o: Row, ...ks: string[]) => ks.forEach((k) => { if (o[k] != null) o[k] = text(o[k]); });
  const times = (o: Row) => { o.times = list(text(o.times)).filter((t) => hour(t)).join(', '); if (o.desde != null) o.desde = amount(o.desde) || 0; };
  const inHouse = (x: unknown) => (Array.isArray(x) ? x : []).filter((i): i is string => typeof i === 'string' && pets.has(i));
  const share = (x: unknown) => (isObject(x) ? Object.fromEntries(Object.entries(x).filter(([k, v]) => pets.has(k) && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])) : undefined);

  take('pets', (p) => {
    p.name = text(p.name) || 'Sem nome'; p.sp = oneOf(Object.keys(SPECIES), p.sp, 'outro'); p.col = OLD_COLORS[text(p.col)] ?? color(p.col, CARD[0]); p.fur = color(p.fur, FUR[0]); p.pat = oneOf(COATS, p.pat, 'liso');
    strings(p, 'breed', 'sex', 'cast', 'chip', 'rg', 'al', 'pain', 'maen', 'ped'); days(p, 'birth');
    for (const k of ['cli', 'pai', 'mae']) if (p[k] != null && !isId(p[k])) p[k] = '';
    if (p.rep) p.rep = '1';
    if (p.chk != null) p.chk = text(p.chk).replace(/[^a-z,]/g, '').slice(0, 60);
    if (p.nc) p.nc = '1';
    if (p.be != null) p.be = text(p.be).split(',').filter((k) => TICKS.includes(k)).join(',');
    if (isObject(p.j)) { const j = p.j; p.j = Object.fromEntries(JEITO.map(([k]) => [k, text(j[k])])); } else delete p.j;
    if (p.arq && !isDay(p.arq)) p.arq = ago(0);
    pets.add(p.id as string);
    return true;
  });
  take('clin', (c) => { c.name = text(c.name) || 'Clínica'; c.tel = text(c.tel).replace(/[^\d+()\s-]/g, '').slice(0, 24); strings(c, 'vet', 'end', 'h'); return true; });
  take('vax', (v) => { v.kind = oneOf(Object.keys(VAX_KINDS), v.kind, 'vacina'); v.price = amount(v.price); v.name = text(v.name) || 'Dose'; strings(v, 'vet', 'lot'); if (v.img && !isImage(v.img)) v.img = ''; if (!isDay(v.next)) v.next = ''; if (v.cada != null) v.cada = amount(v.cada) || ''; return own(v) && isDay(v.date); });
  take('visits', (v) => { amounts(v, 'cost', 'extra'); v.time = hour(v.time); v.done = !!v.done; v.kind = text(v.kind) || 'Consulta'; v.reason = text(v.reason) || 'Consulta'; strings(v, 'clinic', 'vet', 'notes', 'retId'); if (!isDay(v.ret)) v.ret = ''; return own(v) && isDay(v.date); });
  take('buys', (b) => {
    b.price = amount(b.price) || 0; b.kg = amount(b.kg); b.pet = own(b) ? b.pet : ''; strings(b, 'desc', 'store', 'nm');
    if (b.stk != null) b.stk = !!b.stk;
    if (b.split) b.split = share(b.split);
    if (isObject(b.prev)) b.prev = Object.fromEntries(Object.entries(b.prev).filter((e): e is [string, Row] => isObject(e[1])).map(([k, x]) => [k, { split: share(x.split), ...(x.nm != null && { nm: text(x.nm) }) }])); else delete b.prev;
    return isId(b.item) && isDay(b.date);
  });
  take('meds', (m) => { times(m); m.name = text(m.name) || 'Remédio'; m.dose = text(m.dose); strings(m, 'obs'); if (!isDay(m.end)) m.end = ''; return own(m) && isDay(m.start); });
  take('foods', (f) => { f.pkg = amount(f.pkg) || 1000; f.left = amount(f.left) || 0; f.name = text(f.name) || 'Ração'; return true; });
  take('plan', (p) => { times(p); p.g = amount(p.g) || 0; return own(p) && isId(p.food); });
  take('boxes', (b) => { times(b); b.every = amount(b.every) || 7; b.pets = inHouse(b.pets); b.name = text(b.name) || 'Caixa'; return true; });
  take('w', (w) => { w.kg = amount(w.kg); return own(w) && isDay(w.date) && Number(w.kg) > 0; });
  take('care', (c) => { times(c); c.every = amount(c.every) || 1; c.name = text(c.name) || 'Cuidado'; strings(c, 'how'); if (!isDay(c.start)) c.start = ''; return own(c) && !!c.times; });
  take('syms', (x) => { x.kinds = texts(x.kinds); x.time = hour(x.time); strings(x, 'note'); return own(x) && isDay(x.date); });
  take('ills', (x) => {
    x.k = isId(x.k) ? x.k : ''; x.name = text(x.name); x.tec = text(x.tec); x.cura = oneOf(['pode', 'nao'], x.cura, ''); x.st = oneOf(['sim', 'suspeita', 'nao'], x.st, 'suspeita'); x.tr = x.st === 'sim' ? oneOf(['sem', 'tratando', 'controlada', 'curado'], x.tr, '') : '';
    for (const k of ['date', 'fim']) if (!isDay(x[k])) x[k] = '';
    strings(x, 'note'); return own(x) && !!x.name;
  });
  take('docs', (d) => { d.kind = text(d.kind) || 'Foto'; strings(d, 'title'); return own(d) && isDay(d.date) && (isImage(d.img) || isPdf(d.img)); });
  take('cios', (c) => { if (!isDay(c.end)) c.end = ''; strings(c, 'note'); return own(c) && isDay(c.start); });
  take('cruz', (c) => {
    c.pet = own(c) ? c.pet : ''; c.macho = pets.has(text(c.macho)) ? c.macho : ''; strings(c, 'par', 'note'); amounts(c, 'price', 'vivos', 'perd'); c.st = oneOf(['sim', 'nao'], c.st, '');
    for (const k of ['date2', 'prev', 'parto']) if (!isDay(c[k])) c[k] = '';
    return !!(c.pet || c.macho) && isDay(c.date);
  });
  take('fil', (f) => { f.name = text(f.name) || 'Filhote'; f.dest = oneOf(['casa', 'lar', 'perda'], f.dest, ''); f.sexo = oneOf(['Fêmea', 'Macho'], f.sexo, ''); strings(f, 'marca', 'quem'); if (!isDay(f.ddata)) f.ddata = ''; f.pid = pets.has(text(f.pid)) ? f.pid : ''; return out.cruz.some((c) => c.id === f.cruz); });
  take('fw', (w) => { w.g = amount(w.g); return isDay(w.date) && Number(w.g) > 0 && out.fil.some((f) => f.id === w.fil); });
  take('log', (l) => {
    l.ts = Number(l.ts); if (l.g != null) l.g = amount(l.g) || 0; if (l.used != null) l.used = amount(l.used) || 0; if (l.pets) l.pets = inHouse(l.pets); strings(l, 'name', 'dose', 'note', 'nm', 'op');
    if (l.key != null && !/^\d{4}-\d\d-\d\d\|[fmbc]\|\w+\|\d\d:\d\d$/.test(text(l.key))) delete l.key;
    return Number(l.ts) > 0 && Number(l.ts) < 4e12 && ['refeicao', 'remedio', 'areia', 'cuidado'].includes(text(l.type)) && (l.type === 'areia' ? isId(l.box) : own(l));
  });
  const a = isObject(src.sand) ? src.sand : {}, m = isObject(src.rem) ? src.rem : { refeicao: true, areia: true, remedio: true, saude: true };
  return {
    ...(out as unknown as Pick<State, ListName>), v: 1,
    sand: { pkg: amount(a.pkg) || 12, left: amount(a.left) || 0, use: amount(a.use) || 3, ...(a.off ? { off: true } : {}) },
    rem: { refeicao: !!m.refeicao, areia: !!m.areia, remedio: !!m.remedio, saude: !!m.saude, dias: amount(m.dias) || 7, ...(m.ok ? { ok: true } : {}) },
    ...(isObject(src.setup) && { setup: { dis: texts(src.setup.dis) } }), ...(src.hi === true && { hi: true }), ...(isDay(src.skip) && { skip: src.skip }), ...(isDay(src.bk) && { bk: src.bk }),
  };
}
