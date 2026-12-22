import { pl } from './text';

const two = (n: number) => String(n).padStart(2, '0');
/** Local calendar day, YYYY-MM-DD. Never via toISOString, which would shift the day. */
export const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export const at = (day: string, time = '00:00') => { const [y, m, d] = day.split('-').map(Number), [h, n] = time.split(':').map(Number); return new Date(y, m - 1, d, h, n); };
export const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(at(s).getTime()) && iso(at(s)) === s;
/** Midnight, `n` days from today. */
export const day = (n: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
export const ago = (n: number) => iso(day(-n));
export const addDays = (s: string, n: number) => { const d = at(s); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
const DAY = 864e5;
/** Whole days from one date to the other; daylight saving does not count. */
export const between = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / DAY);
/** Days from today: negative in the past. */
export const diff = (s: string) => between(ago(0), s);
export const daysSince = (ts: number) => Math.floor((Date.now() - ts) / DAY);
/** "datetime-local" value. */
export const localStamp = (ts: number) => { const d = new Date(ts); return `${iso(d)}T${hhmm(d)}`; };

const short = (s: string) => s.replace(/ de /g, ' ').replace('.', '');
/** 3 dez 2026 */
export const fd = (s: string) => short(at(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }));
/** 3 dez */
export const dm = (s: string) => short(at(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }));
export const rel = (s: string) => { const n = diff(s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n > 0 ? `em ${n} dias` : n === -1 ? 'ontem' : `há ${-n} dias`; };
export const relTs = (ts: number) => rel(iso(new Date(ts)));
export const since = (ts: number) => {
  if (!ts) return 'sem registro';
  const h = (Date.now() - ts) / 36e5;
  return h < 1 ? 'há menos de 1 hora' : h < 24 ? `há ${pl(Math.floor(h), 'hora', 'horas')}` : `há ${pl(Math.floor(h / 24), 'dia', 'dias')}`;
};
export const age = (birth?: string) => {
  if (!birth) return '';
  const b = at(birth), n = new Date();
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
  if (n.getDate() < b.getDate()) m--;
  return m < 1 ? 'menos de 1 mês' : m < 12 ? pl(m, 'mês', 'meses') : pl(Math.floor(m / 12), 'ano', 'anos');
};
/** YYYY-MM, `n` months ago. */
export const month = (n: number) => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth() - n, 1)).slice(0, 7); };
export const monthName = (m: string, o: Intl.DateTimeFormatOptions) => at(`${m}-01`).toLocaleDateString('pt-BR', o).replace('.', '');
export const monthsFrom = (d: string) => { const a = at(d), n = new Date(); return (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth() + 1; };

/** Saved times, "07:30, 19:00", as a list. */
export const list = (t?: string) => (t ?? '').split(/[,;\s]+/).filter((x) => /^\d{1,2}:\d{2}$/.test(x)).map((x) => x.padStart(5, '0'));

/** Times the way people write them ("8h e 20h", "8:00", "0800"); null when any part is not a time. */
export function parseTimes(text: string): string[] | null {
  const parts = text.toLowerCase().replace(/\s+(e|às|as)\s+/g, ' ').split(/[,;\s]+/).filter(Boolean);
  const out = parts.map((p) => {
    const m = /^(\d{1,2})[:h]?(\d{2})?(?:min|m|h)?$/.exec(p);
    return m && Number(m[1]) < 24 && Number(m[2] ?? 0) < 60 ? `${two(Number(m[1]))}:${m[2] ?? '00'}` : null;
  });
  return out.length && !out.includes(null) ? [...new Set(out as string[])].sort() : null;
}
