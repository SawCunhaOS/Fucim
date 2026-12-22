import { Call, Item, Lines, Ul, tone } from '@/app/parts';
import { iconOf } from '@/app/labels';
import { openForm, openMenu, toggleFold, useApp } from '@/app/store';
import { nameOf, pet, type Due } from '@/shared/lib/care';
import { ago, at, diff, fd, rel } from '@/shared/lib/dates';
import type { Entry } from '@/shared/lib/history';
import { and, join, pl } from '@/shared/lib/text';
import type { Clinic } from '@/shared/lib/types';
import { Icon } from '@/shared/ui/Icon';

export const Calendar = ({ day, color = '#cccccc' }: { day: string; color?: string }) => <span className="cal pc" style={tone(color)}>{Number(day.slice(8))}<small>{at(day).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small></span>;

/** A date in the agenda: a late vaccine asks what to do, anything else opens its own form. */
export function DateItem({ d }: { d: Due }) {
  const { s } = useApp(), n = diff(d.date), late = n < 0, menu = d.vax && late ? `v:${d.vax.id}` : undefined, f: [string, string] = d.visit ? ['consulta', d.visit.id] : ['vacina', `v:${d.vax!.id}`];
  return (
    <li><button type="button" className="it" {...(menu ? { 'data-menu': menu } : { 'data-f': f[0], 'data-a': f[1] })} onClick={() => (menu ? openMenu(menu) : openForm(...f))}>
      <Calendar day={d.date} color={pet(s, d.pet)?.col} />
      <span className="m"><b>{d.t}</b><small>{nameOf(s, d.pet)}, <span className={late ? 'lt' : ''}>{late ? (d.visit ? 'a data passou ' : 'venceu ') : ''}{rel(d.date)}{d.time ? ` às ${d.time}` : ''}</span></small></span><Icon name="next" />
    </button></li>
  );
}

/** `who`: also says which pets go there. */
export function ClinicItem({ c, who = false }: { c: Clinic; who?: boolean }) {
  const { s } = useApp(), names = s.pets.filter((p) => !p.arq && p.cli === c.id).map((p) => p.name);
  return <li className="rw"><Item f={['clinica', c.id]} icon="vet" title={c.name} sub={<Lines of={[join([c.tel || 'Sem telefone', c.vet, c.h]), who && (names.length ? and(names) : 'Nenhum bicho ligado a ela')]} />} /><Call c={c} /></li>;
}

const OPEN: Partial<Record<Entry['src'], [string, string]>> = { cios: ['cio', 'e:'], cruz: ['cruza', 'e:'], parto: ['parto', ''], log: ['marca', ''], vax: ['vacina', 'e:'], visits: ['consulta', ''], buys: ['compra', 'b:'], w: ['peso', 'e:'], syms: ['sintoma', 'e:'] };
const EntryItem = ({ e }: { e: Entry }) => { const { s } = useApp(), o = OPEN[e.src]; return <li><Item f={o && [o[0], o[1] + e.id]} menu={o ? undefined : `d:${e.id}`} icon={iconOf(e)} title={e.title} sub={e.sub} color={pet(s, e.pet)?.col} /></li>; };
const COUNT: [Entry['type'], string, string][] = [['refeicao', 'refeição', 'refeições'], ['remedio', 'remédio', 'remédios'], ['areia', 'limpeza', 'limpezas'], ['cuidado', 'cuidado', 'cuidados']];
/** The diary by day: what happened comes first; the day's routine fits in one line that opens the hours. */
export function Days({ entries, max, folded }: { entries: Entry[]; max: number; folded: boolean }) {
  const days = [...new Set(entries.map((e) => e.day))].slice(0, max);
  return <>{days.map((d) => {
    const all = entries.filter((e) => e.day === d), routine = folded ? all.filter((e) => e.routine) : [], events = folded ? all.filter((e) => !e.routine) : all;
    return (
      <div key={d}><h2 className="sub">{d === ago(0) ? 'Hoje' : d === ago(1) ? 'Ontem' : fd(d)}</h2><div className="cd">
        {events.length > 0 && <Ul>{events.map((e) => <EntryItem key={e.src + e.id} e={e} />)}</Ul>}
        {routine.length > 0 && <Routine k={`r-${d}`} list={routine} />}</div></div>
    );
  })}</>;
}
function Routine({ k, list }: { k: string; list: Entry[] }) {
  const on = !!useApp().ui.fold[k], text = COUNT.map(([t, a, b]) => { const n = list.filter((e) => e.type === t).length; return n > 0 && pl(n, a, b); });
  return <><RoutineToggle k={k} on={on} text={`Rotina: ${join(text)}`} />{on && <Ul>{list.map((e) => <EntryItem key={e.id} e={e} />)}</Ul>}</>;
}
const RoutineToggle = ({ k, on, text }: { k: string; on: boolean; text: string }) => <button type="button" className="rot sm mut" data-fold={k} aria-expanded={on} onClick={() => toggleFold(k)}><span>{text}</span><Icon name="down" /></button>;
