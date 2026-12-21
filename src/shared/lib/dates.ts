const two = (n: number) => String(n).padStart(2, '0');
/** Local calendar day, YYYY-MM-DD. Never via toISOString, which would shift the day. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export const at = (day: string, time = '00:00') => new Date(`${day}T${time}:00`);
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const longDay = (d: Date) => d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const isDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(at(s).getTime()) && isoDay(at(s)) === s;

/** Times the way people write them ("8h e 20h", "8:00", "0800"); null when any part is not a time. */
export function parseTimes(text: string): string[] | null {
  const parts = text.toLowerCase().replace(/\s+(e|às|as)\s+/g, ' ').split(/[,;\s]+/).filter(Boolean);
  const out = parts.map((p) => {
    const m = /^(\d{1,2})[:h]?(\d{2})?(?:min|m|h)?$/.exec(p);
    return m && Number(m[1]) < 24 && Number(m[2] ?? 0) < 60 ? `${two(Number(m[1]))}:${m[2] ?? '00'}` : null;
  });
  return out.length && !out.includes(null) ? [...new Set(out as string[])].sort() : null;
}

/** "3", "3,5" or "1.500": pt-BR decimal comma and thousands dot. NaN when it is not a number. */
export function parseNumber(text: string): number {
  const s = text.trim();
  if (!s) return NaN;
  return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
}
