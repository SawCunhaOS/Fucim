import { howMuch } from './dose';
import { active, live, usedOn } from './care';
import { addDays, ago, at, diff, fd, hhmm, iso, list } from './dates';
import { and, join, pl } from './text';
import type { State } from './types';

const stamp = (day: string, time: string) => `${day.replace(/-/g, '')}T${time.replace(':', '')}00`;
const safe = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const encoder = new TextEncoder();
/** RFC 5545: at most 75 bytes a line, never cutting a character in half. */
function fold(line: string) {
  const out: string[] = []; let cur = '', size = 0;
  for (const c of line) { const n = encoder.encode(c).length; if (size + n > 74) { out.push(cur); cur = ' '; size = 1; } cur += c; size += n; }
  return [...out, cur].join('\r\n');
}
export interface Event { id: string; day: string; time: string; title: string; note?: string; every?: number; until?: string; /** days ahead for a first alert */ ahead?: number }

/**
 * The reminders the person turned on, as calendar events. A web app cannot ring while closed without a server; the phone's calendar can.
 * Each event keeps the same id on every export, so calendars that support it replace the old one instead of duplicating.
 */
export function reminders(s: State): Event[] {
  const out: Event[] = [], t = ago(0), groups = new Map<string, Event & { who: string[] }>();
  const group = (kind: string, verb: string, time: string, who: string) => {
    const k = `${kind}-${time.replace(':', '')}`, g = groups.get(k);
    if (g) { if (!g.who.includes(who)) g.who.push(who); } else groups.set(k, { id: k, day: t, time, title: verb, every: 1, who: [who] });
  };
  if (s.rem.refeicao) active(s).forEach((p) => s.plan.filter((x) => x.pet === p.id).forEach((x) => list(x.times).forEach((h) => group('comida', 'Dar comida', h, p.name))));
  if (s.rem.areia) s.boxes.filter((b) => !b.pets.length || b.pets.some((id) => live(s, id))).forEach((b) => list(b.times).forEach((h) => group('areia', 'Limpar a areia', h, b.name)));
  out.push(...[...groups.values()].map(({ who, ...e }) => ({ ...e, title: `${e.title}: ${and(who)}` })));
  if (s.rem.remedio) s.meds.filter((m) => live(s, m.pet) && (m.start > t || usedOn(m, t))).forEach((m) => list(m.times).forEach((time) =>
    out.push({ id: `remedio-${m.id}-${time.replace(':', '')}`, day: m.start > t ? m.start : t, time, title: `${m.name}: ${live(s, m.pet)!.name}`, note: howMuch(m), every: 1, until: m.end })));
  active(s).forEach((p) => s.care.filter((c) => c.pet === p.id).forEach((c) => {
    const every = c.every || 1, last = s.log.filter((l) => l.type === 'cuidado' && l.pet === c.pet && l.name === c.name).map((l) => iso(new Date(l.ts))).sort().at(-1), next = every > 1 && last ? addDays(last, every) : c.start;
    list(c.times).slice(0, every > 1 ? 1 : undefined).forEach((time) => out.push({ id: `cuidado-${c.id}-${time.replace(':', '')}`, day: next > t ? next : t, time, title: `${c.name}: ${p.name}`, note: c.how, every }));
  }));
  if (s.rem.saude) {
    const dated = new Map<string, State['vax'][number]>();
    s.vax.forEach((v) => { const k = v.pet + v.kind + v.name.toLowerCase(), c = dated.get(k); if (!c || c.date <= v.date) dated.set(k, v); });
    [...dated.values()].filter((v) => v.next && diff(v.next) >= 0 && live(s, v.pet)).forEach((v) => out.push({ id: `dose-${v.id}`, day: v.next, time: '09:00', title: `${v.name}: ${live(s, v.pet)!.name}`, note: 'Data anotada na caderneta.', ahead: s.rem.dias }));
    s.visits.filter((v) => !v.done && diff(v.date) >= 0 && live(s, v.pet)).forEach((v) => out.push({ id: `consulta-${v.id}`, day: v.date, time: v.time || '09:00', title: `${v.reason}: ${live(s, v.pet)!.name}`, note: join([v.clinic, v.vet]), ahead: s.rem.dias }));
  }
  return out;
}
/** "Todo dia, às 07:30" */
export const eventWhen = (e: Event) => `${e.every ? (e.every > 1 ? `A cada ${e.every} dias` : 'Todo dia') : fd(e.day)}, às ${e.time}${e.until ? `, até ${fd(e.until)}` : ''}`;
const utc = (d: Date) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
/** Opens Google Calendar with the event already filled in; the person only has to save it. */
export function googleLink(e: Event): string {
  const start = at(e.day, e.time), end = new Date(start.getTime() + 15 * 6e4), rule = `RRULE:FREQ=DAILY${(e.every ?? 1) > 1 ? `;INTERVAL=${e.every}` : ''}${e.until ? `;UNTIL=${utc(at(e.until, '23:59'))}` : ''}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${stamp(iso(start), hhmm(start))}/${stamp(iso(end), hhmm(end))}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, ...(e.note && { details: e.note }), ...(e.every && { recur: rule }) });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
/** The .ics file for the phone's calendar. Times are local, without a time zone: 8 am is 8 am wherever the phone is. */
export function calendarFile(s: State): string {
  const now = utc(new Date());
  const alarm = (trigger: string, text: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(text)}`, `TRIGGER:${trigger}`, 'END:VALARM'];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SawCunhaOS//Fucim//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Fucim',
    ...reminders(s).flatMap((e) => [
      'BEGIN:VEVENT', `UID:${e.id}@fucim`, `DTSTAMP:${now}`, `DTSTART:${stamp(e.day, e.time)}`, 'DURATION:PT15M', `SUMMARY:${safe(e.title)}`, ...(e.note ? [`DESCRIPTION:${safe(e.note)}`] : []),
      ...(e.every ? [`RRULE:FREQ=DAILY${e.every > 1 ? `;INTERVAL=${e.every}` : ''}${e.until ? `;UNTIL=${stamp(e.until, '23:59')}` : ''}`] : []),
      'TRANSP:TRANSPARENT', ...alarm(e.every ? 'PT0M' : '-PT2H', e.title), ...(e.ahead && at(e.day).getTime() > at(ago(0)).getTime() ? alarm(`-P${e.ahead}D`, `${e.title}, em ${pl(e.ahead, 'dia', 'dias')}`) : []), 'END:VEVENT',
    ]), 'END:VCALENDAR'];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
