import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router';
import { Add, Empty, Head, Lines, Ul, tone } from '@/app/parts';
import { calmMotion, openForm, openMenu, useApp } from '@/app/store';
import { useReport } from '@/features/today/HealthLines';
import { Facts } from '@/features/pet/tabs';
import { currentDoses, pet } from '@/shared/lib/care';
import { diff, fd, rel } from '@/shared/lib/dates';
import { plain, weight } from '@/shared/lib/text';
import type { Pet, Vax, VaxKind } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon, type IconName } from '@/shared/ui/Icon';

const KIND_ICON: Record<VaxKind, IconName> = { vacina: 'vac', vermifugo: 'pill', antipulga: 'drop' };
/** Each dose is a stamp; the next one is an empty space with the date. */
function Stamps({ p, kinds, empty }: { p: Pet; kinds: VaxKind[]; empty: string }) {
  const { s } = useApp(), all = s.vax.filter((v) => v.pet === p.id && kinds.includes(v.kind)).sort((a, b) => a.date.localeCompare(b.date)), current = currentDoses(s), groups = new Map<string, Vax[]>();
  all.forEach((v) => { const k = v.kind + plain(v.name); groups.set(k, [...(groups.get(k) ?? []), v]); });
  if (!all.length) return <Empty>{empty}</Empty>;
  return <>{[...groups].map(([k, list]) => {
    const last = current.find((c) => list.includes(c)), late = !!last?.next && diff(last.next) < 0;
    return (
      <div key={k} className="vg"><h3>{(last ?? list[0]).name}</h3><div className="sls">
        {list.map((v) => <button key={v.id} type="button" className="sl" data-f="vacina" data-a={`e:${v.id}`} onClick={() => openForm('vacina', `e:${v.id}`)}>{v.img ? <img src={v.img} alt="Foto do adesivo" /> : <Icon name={KIND_ICON[v.kind]} />}<b className="num">{fd(v.date)}</b><small><Lines of={[v.lot && `lote ${v.lot}`, v.vet]} /></small></button>)}
        {!p.arq && last?.next && <button type="button" className={`sl nx1 ${late ? 'no' : ''}`} {...(late ? { 'data-menu': `v:${last.id}` } : { 'data-f': 'vacina', 'data-a': `v:${last.id}` })} onClick={() => (late ? openMenu(`v:${last.id}`) : openForm('vacina', `v:${last.id}`))}><Icon name="cal" /><b className="num">{fd(last.next)}</b><small className={late ? 'lt' : ''}>Próxima dose<br />{late ? 'venceu ' : ''}{rel(last.next)}</small></button>}
      </div></div>
    );
  })}</>;
}

const PAGES = 4;
export function BookletPage() {
  const { id = '' } = useParams(), { s } = useApp(), { state } = useLocation() as { state: unknown }, p = pet(s, id), book = useRef<HTMLDivElement>(null), [page, setPage] = useState(0), report = useReport();
  const step = (k: HTMLElement) => (k.children[1] as HTMLElement).offsetLeft - (k.children[0] as HTMLElement).offsetLeft;
  const inside = (state as { sec?: string } | null)?.sec === 'book';
  // coming from the pet page, it opens on the vaccines, past the cover
  useLayoutEffect(() => { const k = book.current; if (inside && k) k.scrollLeft = step(k); }, [inside, id]);
  useEffect(() => {
    const k = book.current;
    if (!k) return;
    const on = () => setPage(Math.max(0, Math.min(PAGES - 1, Math.round(k.scrollLeft / (step(k) || 1)))));
    on(); k.addEventListener('scroll', on, { passive: true });
    return () => k.removeEventListener('scroll', on);
  }, [id]);
  if (!p) return <Navigate to="/bichos" replace />;
  const l = !p.arq, weights = s.w.filter((w) => w.pet === id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const turn = (d: number) => { const k = book.current!; k.scrollTo({ left: k.scrollLeft + d * k.clientWidth * 0.95, behavior: calmMotion() ? 'auto' : 'smooth' }); };
  return (
    <div className="in pc" style={tone(p.col)}><Head title="Caderneta" />
      <div className="pgn" id="pgn"><button type="button" className="ico" data-pgn="-1" aria-label="Página anterior" disabled={!page} onClick={() => turn(-1)}><Icon name="back" /></button><span aria-live="polite">{page + 1} de {PAGES}</span><button type="button" className="ico" data-pgn="1" aria-label="Próxima página" disabled={page === PAGES - 1} onClick={() => turn(1)}><Icon name="next" /></button></div>
      <div className="book" id="book" ref={book} tabIndex={0} role="region" aria-label="Páginas da caderneta">
        <section className="leaf cov"><div><p className="mut">Caderneta de vacinação</p><h2>{p.name}</h2></div><span className="pt" style={{ viewTransitionName: `p-${id}` }}><Face look={p} /></span><Facts p={p} /></section>
        <section className="leaf"><div className="hh"><h2>Vacinas</h2>{l && <Add f="vacina" a={`p:${id}`}>Dose</Add>}</div><Stamps p={p} kinds={['vacina']} empty="Nenhuma vacina registrada. Copie da carteirinha de papel, uma dose por vez." /></section>
        <section className="leaf"><div className="hh"><h2>Vermes, pulgas e carrapatos</h2>{l && <Add f="vacina" a={`p:${id}:vermifugo`}>Dose</Add>}</div><Stamps p={p} kinds={['vermifugo', 'antipulga']} empty="Nada registrado ainda." /></section>
        <section className="leaf"><div className="hh"><h2>Peso</h2>{l && <Add f="peso" a={id}>Peso</Add>}</div>{weights.length ? <Ul>{weights.map((w) => <li key={w.id} className="hh" style={{ paddingBlock: 12 }}><span>{fd(w.date)}</span><b className="num">{weight(w.kg)}</b></li>)}</Ul> : <Empty>Nenhuma pesagem ainda.</Empty>}<p className="sm mut" style={{ marginTop: 18 }}>Registro de quem cuida. Não substitui a carteira assinada pelo veterinário.</p></section>
      </div><div className="acts"><button type="button" className="btn" data-rep={id} onClick={() => report(id)}>Relatório para o veterinário</button></div></div>
  );
}
