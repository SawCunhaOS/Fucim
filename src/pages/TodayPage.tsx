import { useState } from 'react';
import { DateItem } from '@/app/lists';
import { dropDraft, readDraft } from '@/app/draft';
import { A, F, M, Ring, tone } from '@/app/parts';
import { change, openForm, openMenu, setUi, useApp } from '@/app/store';
import { HouseCard, PetCard, ToDo, cardOpen } from '@/features/today/Cards';
import { TaskRow } from '@/features/today/TaskRow';
import { active, due, overdue, pending, pet, shiftOf, today, tomorrow, visitsToday, yesterday, type Due } from '@/shared/lib/care';
import { hasNews, newsSeen } from '@/shared/lib/changelog';
import { ago, diff } from '@/shared/lib/dates';
import { and, cap, of, pl, the } from '@/shared/lib/text';
import { CARD, type State } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';

const SHIFTS = ['manhã', 'tarde', 'noite'];

function FirstTime({ archived }: { archived: boolean }) {
  const looks = [{ sp: 'gato', fur: '#e8a55b', pat: 'tigrado', c: 1 }, { sp: 'cachorro', fur: '#c98a4b', pat: 'liso', c: 0 }, { sp: 'coelho', fur: '#f3efe6', pat: 'liso', c: 5 }] as const;
  return (
    <div className="in"><div className="hd"><div className="hh"><h1>Quem mora com você?</h1></div><p>Fucim é o diário dos seus bichos. Comece pelo primeiro: só o nome é obrigatório.</p></div>
      <div className="pcs" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', maxWidth: 520, marginBottom: 18 }} aria-hidden="true">{looks.map(({ c, ...look }) => <span key={look.sp} className="pcard pc" style={{ ...tone(CARD[c]), minHeight: 0, paddingTop: 6 }}><span className="pt" style={{ gridRow: 3, height: 110 }}><Face look={look} /></span></span>)}</div>
      <F f="pet" className="btn p">Cadastrar bicho</F>
      <div className="acts"><F f="restaurar">Já uso em outro aparelho</F>{archived && <A className="lk" to="/bichos">Ver arquivados</A>}</div></div>
  );
}

const DATE: Record<Due['k'], string> = { vacina: 'a vacina', vermifugo: 'o remédio de verme', antipulga: 'o remédio de pulga', consulta: 'a data do veterinário' };
/** The screen in one sentence: [title, complement]. */
function headline(s: State, all: ReturnType<typeof today>): [string, string] {
  const pets = active(s), date = (d: Due) => `${DATE[d.k]} ${of(pet(s, d.pet))}`, next = all.find((t) => !t.log && t.later), after = next ? `Próximo: ${next.a}, ${next.time}` : '';
  const missing = pets.filter((p) => all.some((t) => t.pet === p.id && pending(t))), boxes = new Set(all.filter((t) => t.box && pending(t)).map((t) => t.box)).size, late = pets.flatMap((p) => overdue(s, p.id)), dates = late.filter((d) => !missing.some((p) => p.id === d.pet)).map(date);
  if (missing.length) {
    const rest = and([...(boxes ? [`a areia de ${pl(boxes, 'caixa', 'caixas')}`] : []), ...dates]);
    return [missing.length === 1 ? `Falta ${the(missing[0])}` : missing.length === 2 ? `Faltam ${missing.map((p) => p.name).join(' e ')}` : `Faltam ${missing.length} bichos`, rest && `e ${rest}`];
  }
  if (boxes) return ['Falta limpar a areia', and([pl(boxes, 'caixa', 'caixas'), ...dates])];
  if (late.length) return [late.length === 1 ? `Falta ${date(late[0])}` : `Faltam ${late.length} datas`, `Os cuidados até agora estão feitos. ${after}`];
  if (!all.length) return pets.some((p) => tomorrow(s, p.id)) ? ['Tudo pronto', 'Os cuidados começam amanhã.'] : ['Nada marcado hoje', 'Crie a rotina de cada bicho para ver os cuidados aqui.'];
  return [next ? 'Tudo feito por agora' : 'Tudo feito hoje', after];
}

function DraftLine() {
  const { s } = useApp(), [draft, setDraft] = useState(() => readDraft(s));
  if (!draft) return null;
  const close = () => { dropDraft(); setDraft(null); };
  return <div className="b casa" style={{ marginBottom: 12 }}><div className="w" style={{ margin: 0 }}><p>Você parou em: <b>{draft.title}</b></p><span className="r2"><button type="button" className="lk" data-draft="1" onClick={() => { close(); openForm(draft.k, draft.a, { values: draft.v }); }}>Continuar</button><button type="button" className="lk" data-draft="" onClick={close}>Descartar</button></span></div></div>;
}
/** Shown once after each update. */
function NewsLine() {
  const [on, setOn] = useState(() => hasNews(true));
  if (!on) return null;
  const close = () => { newsSeen(); setOn(false); };
  return <div className="b casa" id="news" style={{ marginBottom: 12 }}><div className="w" style={{ margin: 0 }}><p>O Fucim foi atualizado para a versão <b>{__APP_VERSION__}</b></p><span className="r2"><button type="button" className="lk" data-news onClick={() => { close(); openMenu('novidades'); }}>O que mudou</button><button type="button" className="lk" data-news-off onClick={close}>Dispensar</button></span></div></div>;
}
export const skipYesterday = () => change((d) => { d.skip = ago(1); return 'Ontem dispensado'; });

export function TodayPage() {
  const { s, ui, fresh } = useApp(), pets = active(s);
  if (!pets.length) return <FirstTime archived={s.pets.length > 0} />;
  const all = today(s), [title, text] = headline(s, all), left = yesterday(s), later = all.filter((t) => t.later && (!t.log || fresh.has(t.key))), shifts = [...new Set(later.map((t) => shiftOf(t.time)))];
  const open = pets.filter((p) => cardOpen(s, p.id, all, fresh, ui.fold)), closed = pets.filter((p) => !open.includes(p)), day = all.filter((t) => !t.prev), done = day.filter((t) => t.log).length, dates = due(s).filter((d) => diff(d.date) > 0).slice(0, 3);
  return (
    <div className="in">
      <div className="hd home"><div><p style={{ margin: 0 }}>{cap(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>{title}</h1>{text && <p>{text}</p>}
        {pets.flatMap((p) => visitsToday(s, p.id)).map((d) => <p key={d.visit!.id}><b style={{ color: 'var(--ink)' }}>Consulta {of(pet(s, d.pet))} hoje{d.time ? ` às ${d.time}` : ''}</b></p>)}</div>
        {day.length > 0 && <div role="img" aria-label={`${done} de ${pl(day.length, 'cuidado feito', 'cuidados feitos')} hoje`}><Ring v={(done / day.length) * 100} big={`${done}/${day.length}`} small="hoje" color="light-dark(#1d7a4c,#5cc492)" /></div>}</div>
      <NewsLine /><DraftLine />
      {left.length > 0 && <div className="b casa" style={{ marginBottom: 12 }}><div className="w" style={{ margin: 0 }}><p>Ontem {left.length === 1 ? 'ficou 1 cuidado' : `ficaram ${left.length} cuidados`} sem marcar</p><span className="r2"><M k="ontem">Ver</M><button type="button" className="lk" data-skip onClick={skipYesterday}>Dispensar</button></span></div></div>}
      <ToDo />
      <div className="day"><div className="pg">{open.map((p) => <PetCard key={p.id} p={p} all={all} />)}{closed.map((p, i) => <PetCard key={p.id} p={p} all={all} solo={closed.length % 2 === 1 && i === closed.length - 1} />)}</div>
        <div className="side"><HouseCard all={all} />
          {later.length > 0 && <section className="cd nx" id="later"><button type="button" className="rot" data-later aria-expanded={ui.more} onClick={() => setUi({ more: !ui.more })}><b>{shifts.length > 1 ? 'Mais tarde' : `À ${SHIFTS[shifts[0]]}`}</b><span className="mut sm" style={{ marginLeft: 'auto' }}>{pl(later.filter((t) => !t.log).length, 'cuidado', 'cuidados')}</span><Icon name="down" /></button>
            {ui.more && <div className="ks" style={{ margin: '0 -8px 8px' }}>{later.map((t) => <TaskRow key={t.key} t={t} who flat />)}</div>}</section>}
          {dates.length > 0 && <section className="cd"><div className="hh" style={{ paddingTop: 6 }}><h2>Próximas datas</h2><A className="lk" to="/bichos" sec="datas">Agenda</A></div><ul className="list">{dates.map((d) => <DateItem key={(d.vax ?? d.visit)!.id} d={d} />)}</ul></section>}</div></div>
    </div>
  );
}
