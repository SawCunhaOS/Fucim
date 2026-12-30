import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { animate, canAnimate, openForm, openMenu, setUi, toggleFold, useApp } from '@/app/store';
import { clinicOf, phoneOf } from '@/shared/lib/clinics';
import { PERIODS, PERIOD_KEYS, type Period } from '@/shared/lib/money';
import { darkOf, type Clinic, type Pet } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon, type IconName } from '@/shared/ui/Icon';

/** A pet's colour as the source of every tone of a block. */
export const tone = (c?: string) => ({ '--c': c, '--ck': c && darkOf(c) }) as CSSProperties;

interface AProps { to: string; className?: string; children: ReactNode; /** section to land on */ sec?: string; style?: CSSProperties; current?: boolean; id?: string; onClick?: () => void; hidden?: boolean }
/** Navigation with the page transition, where the browser and the person allow it. */
export function useGo() {
  const navigate = useNavigate();
  return (to: string, state?: unknown) => {
    const run = () => Promise.resolve(navigate(to, { state, flushSync: true }));
    if (!canAnimate()) { void run(); return; }
    const t = document.startViewTransition(run);
    t.finished.catch(() => { /* skipped by a newer one */ }); t.ready.catch(() => { /* idem */ });
  };
}
/** Internal link. `hidden`: repeats a link next to it, so keyboard and screen readers skip it. */
export function A({ to, sec, current, onClick, hidden, ...rest }: AProps) {
  const go = useGo(), state = sec ? { sec } : undefined;
  const click = (e: MouseEvent) => {
    document.documentElement.style.setProperty('--dx', '1'); onClick?.();
    if (!canAnimate() || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); go(to, state);
  };
  return <Link {...rest} to={to} state={state} data-s={sec} aria-current={current ? 'page' : undefined} {...(hidden && { tabIndex: -1, 'aria-hidden': true })} onClick={click} />;
}

interface FProps { id?: string; f: string; a?: string; className?: string; children: ReactNode; label?: string; style?: CSSProperties }
/** Button that opens a form. */
export const F = ({ id, f, a = '', className = 'lk', children, label, style }: FProps) => <button type="button" id={id} className={className} style={style} data-f={f} data-a={a} aria-label={label} onClick={() => openForm(f, a)}>{children}</button>;
export const Add = ({ f, a, children }: { f: string; a?: string; children: ReactNode }) => <F f={f} a={a}><Icon name="plus" />{children}</F>;
export const M = ({ k, className = 'lk', children }: { k: string; className?: string; children: ReactNode }) => <button type="button" className={className} data-menu={k} onClick={() => openMenu(k)}>{children}</button>;

export const Empty = ({ children, f, a, action }: { children: ReactNode; f?: string; a?: string; action?: string }) => <div className="empty"><p>{children}</p>{f && <F f={f} a={a} className="btn p">{action}</F>}</div>;

export function Fold({ k, more, less = more }: { k: string; more: string; less?: string }) {
  const on = !!useApp().ui.fold[k];
  return <button type="button" className="lk" data-fold={k} aria-expanded={on} onClick={() => toggleFold(k)}>{on ? less : more}<Icon name="down" /></button>;
}
export const Avatar = ({ p }: { p?: Pet }) => <span className="av" style={tone(p?.col ?? 'var(--sf2)')}>{p && <Face look={p} />}</span>;
export const Bar = ({ v }: { v: number }) => <div className="br"><i style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></div>;
export const Ring = ({ v, big, small, color }: { v: number; big: ReactNode; small: string; color?: string }) => <div className="ring" style={{ '--v': Math.max(0, Math.min(100, v)), ...(color && { '--rc': color }) } as CSSProperties}><span>{big}<small>{small}</small></span></div>;

export const Head = ({ title, right, children }: { title: string; right?: ReactNode; children?: ReactNode }) => <div className="hd"><div className="hh"><h1>{title}</h1>{right}</div>{children && <p>{children}</p>}</div>;
/** `raw`: the content brings its own cards. */
export const Sec = ({ id, title, right, raw, children }: { id: string; title: string; right?: ReactNode; raw?: boolean; children: ReactNode }) => <section className="z" id={`s-${id}`}><div className="hh"><h2>{title}</h2>{right}</div>{raw ? children : <div className="cd">{children}</div>}</section>;
export const Ul = ({ children }: { children: ReactNode }) => <ul className="list">{children}</ul>;
export const Tabs = ({ items, current }: { items: [string, string][]; current: string }) => {
  const at = items.findIndex(([to]) => to === current);
  return <nav className="sgs" aria-label="Partes desta tela">{items.map(([to, t], i) => <A key={to} to={to} current={i === at} onClick={() => { document.documentElement.style.setProperty('--dx', i < at ? '-1' : '1'); }}>{i === at && <i />}<span>{t}</span></A>)}</nav>;
};

interface ItemProps { icon: IconName; title: ReactNode; sub?: ReactNode; right?: ReactNode; color?: string; f?: [string, string]; menu?: string; onClick?: () => void; data?: Record<string, string | undefined>; label?: string }
/** A line that opens something: a form, a menu or whatever `onClick` does. */
export function Item({ icon, title, sub, right, color, f, menu, onClick, data }: ItemProps) {
  const attrs = f ? { 'data-f': f[0], 'data-a': f[1] } : menu ? { 'data-menu': menu } : data;
  return (
    <button type="button" className="it" {...attrs} onClick={onClick ?? (() => (f ? openForm(...f) : openMenu(menu!)))}>
      <span className="dot pc" style={color ? tone(color) : undefined}><Icon name={icon} /></span>
      <span className="m"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {right && <span className="e num">{right}</span>}<Icon name="next" />
    </button>
  );
}
/** Lines of text one under the other, skipping the empty ones. */
export const Lines = ({ of }: { of: ReactNode[] }) => <>{of.filter((x) => x !== undefined && x !== null && x !== false && x !== '').map((x, i) => <span key={i}>{i > 0 && <br />}{x}</span>)}</>;

/** Chooses a pet for the filters. */
export function Faces({ value, onPick, all = true, attr = 'pet' }: { value: string; onPick: (id: string) => void; all?: boolean; attr?: string }) {
  const { s } = useApp(), data = (v: string) => ({ [`data-${attr}`]: v });
  return (
    <div className="fl" role="group" aria-label="Escolher bicho">
      {all && <button type="button" {...data('all')} aria-pressed={value === 'all'} onClick={() => onPick('all')}><span className="av all"><Icon name="paw" /></span><span className="n">Todos</span></button>}
      {s.pets.filter((p) => !p.arq || p.id === value).map((p) => <button key={p.id} type="button" {...data(p.id)} aria-pressed={value === p.id} onClick={() => onPick(p.id)}><Avatar p={p} /><span className="n">{p.name}</span></button>)}
    </div>
  );
}
export const pickPet = (id: string) => animate(() => setUi({ pet: id }));
/** Another touch on the chosen pet goes back to all. */
export const PetFilter = () => { const { ui } = useApp(); return <Faces value={ui.pet} onPick={(id) => pickPet(ui.pet === id ? 'all' : id)} />; };
export const Chips = ({ attr, value, items, onPick }: { attr: string; value: string; items: [string, string][]; onPick: (v: string) => void }) => <div className="chs" role="group" aria-label="Filtrar por tipo">{items.map(([v, n]) => <button key={v} type="button" data-set={attr} data-v={v} aria-pressed={value === v} onClick={() => onPick(v)}>{n}</button>)}</div>;
export const PeriodPicker = () => { const { ui } = useApp(); return <select id="u_per" aria-label="Período" value={ui.per} onChange={(e) => setUi({ per: e.target.value as Period })}>{PERIOD_KEYS.map((k) => <option key={k} value={k}>{PERIODS[k]}</option>)}</select>; };

export const Call = ({ c, className = 'lk', named = false }: { c?: Clinic; className?: string; named?: boolean }) => (phoneOf(c) ? <a className={className} href={`tel:${phoneOf(c)}`} aria-label={`Ligar para ${c!.name}`}><Icon name="phone" />{named ? `Ligar para ${c!.name}` : 'Ligar'}</a> : null);
export const useClinic = (id?: string) => clinicOf(useApp().s, id);
/** Big shortcut in the pet's colour. */
export const CapBody = ({ icon, title, sub }: { icon: IconName; title: string; sub: string }) => <><span className="pt" style={{ placeItems: 'center', padding: 0 }}><Icon name={icon} /></span><span><b>{title}</b><small>{sub}</small></span><Icon name="next" /></>;
