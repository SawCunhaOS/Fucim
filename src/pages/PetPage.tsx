import { useEffect, useRef } from 'react';
import { Navigate, useParams } from 'react-router';
import { A, Avatar, Tabs, tone } from '@/app/parts';
import { useApp } from '@/app/store';
import { Costs, Health, HistoryTab, RoutineTab, Summary } from '@/features/pet/tabs';
import { active, calm, pet } from '@/shared/lib/care';
import { forLife } from '@/shared/lib/diseases';
import { age } from '@/shared/lib/dates';
import { PET_TABS, petUrl, type PetTab } from '@/shared/lib/routes';
import { join, kindOf, weight } from '@/shared/lib/text';
import { Face } from '@/shared/ui/Face';
import { bringBack } from './PetsPage';

const PANELS = { '': Summary, saude: Health, rotina: RoutineTab, gastos: Costs, historico: HistoryTab };
const NO_SWIPE = '.book,.fl,.chs,.sgs,.docs,svg#chart';

export function PetPage() {
  const { id = '', aba = '' } = useParams(), { s } = useApp(), p = pet(s, id), root = useRef<HTMLDivElement>(null);
  // a sideways swipe changes the tab, except from the edge, where the phone goes back
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let x = 0, y = 0, ok = false;
    const start = (e: TouchEvent) => { const t = e.touches[0]; x = t.clientX; y = t.clientY; ok = e.touches.length === 1 && x > 24 && !(e.target as Element).closest(NO_SWIPE); };
    const end = (e: TouchEvent) => {
      const t = e.changedTouches[0], dx = t.clientX - x;
      if (!ok || Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(t.clientY - y)) return;
      const now = el.querySelector('.sgs [aria-current]'), to = dx < 0 ? now?.nextElementSibling : now?.previousElementSibling;
      (to as HTMLElement | null)?.click();
    };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchend', end, { passive: true });
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchend', end); };
  }, [id]);
  if (!p) return <Navigate to="/bichos" replace />;
  if (!Object.hasOwn(PANELS, aba)) return <Navigate to={petUrl(id)} replace />;
  const tab = aba as PetTab, Panel = PANELS[tab], kg = s.w.filter((w) => w.pet === id).sort((a, b) => a.date.localeCompare(b.date)).at(-1), others = active(s).filter((q) => q.id !== id);
  return (
    <div className="fic" ref={root}>
      <div className="ph pc" style={tone(p.col)}><div className="in"><div className="tt1"><h1>{p.name}</h1><p className="mut">{join([kindOf(p), age(p.birth)])}</p>
        <div className="cx">{kg && <span className="chip num">{weight(kg.kg)}</span>}{p.al && <span className="chip no">Alergia: {p.al.toLowerCase()}</span>}{forLife(s, id).map((x) => <span key={x.id} className="chip no">{x.name}</span>)}{p.arq && <span className="chip">Arquivado</span>}</div>{p.arq && <div className="acts"><button type="button" className="btn p" data-unarq={id} onClick={() => bringBack(p)}>Reativar</button></div>}</div>
        <span className="pt" style={{ viewTransitionName: `p-${id}` }}><Face look={p} sleeping={calm(s, id)} /></span></div></div>
      <div className="in pc" style={tone(p.col)}>
        {others.length > 0 && <div className="fl sw1" role="group" aria-label="Trocar de bicho">{others.map((q) => <A key={q.id} to={petUrl(q.id, tab)}><Avatar p={q} /><span className="n">{q.name}</span></A>)}</div>}
        <Tabs items={PET_TABS.map(([t, n]) => [petUrl(id, t), n])} current={petUrl(id, tab)} /><div className="pan"><Panel key={id} p={p} /></div></div>
    </div>
  );
}
