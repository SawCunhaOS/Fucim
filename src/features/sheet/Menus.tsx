import type { ReactNode } from 'react';
import { Call, F, Item, Ul, useClinic } from '@/app/parts';
import { change, closeSheet, getApp, openForm, remove, useApp } from '@/app/store';
import { CalendarSheet } from '@/features/settings/Calendar';
import { InstallSheet } from '@/features/settings/Install';
import { About, News, Settings } from '@/features/settings/Settings';
import { useReport } from '@/features/today/HealthLines';
import { TaskRow } from '@/features/today/TaskRow';
import { active, markDone, nameOf, pet, yesterday, type TodayTask } from '@/shared/lib/care';
import { ago, at, fd, rel } from '@/shared/lib/dates';
import { isPdf, openPdf, savePdf } from '@/shared/lib/download';
import { by, of } from '@/shared/lib/text';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { SheetTop } from './FormSheet';

const Frame = ({ title, children }: { title: string; children: ReactNode }) => <div className="mn"><SheetTop title={title} />{children}</div>;
const CallClinic = ({ id }: { id: string }) => <Call c={useClinic(id)} className="btn" named />;

const EVENTS: [f: string, a: string, icon: IconName, label: string][] = [['refeicao', '', 'bowl', 'Refeição'], ['areia', '', 'litter', 'Areia'], ['cuidado', '', 'walk', 'Passeio, água, brincar'], ['dose', '', 'pill', 'Dei um remédio'], ['sintoma', '', 'note', 'Sintoma'], ['peso', '', 'scale', 'Peso'], ['vacina', '', 'vac', 'Vacina, vermes e pulgas'], ['consulta', 'd:', 'vet', 'Ida ao veterinário'], ['compra', '', 'bag', 'Compra']];
const NEW: [f: string, label: string][] = [['remedio', 'Novo remédio'], ['rotina', 'Novo cuidado'], ['doenca', 'Doença'], ['doc', 'Exame, foto ou receita'], ['clinica', 'Nova clínica'], ['pet', 'Novo bicho']];
function Register() {
  if (!active(useApp().s).length) return <Frame title="Registrar"><p className="mut">Cadastre um bicho para começar a registrar.</p><F f="pet" className="btn p">Cadastrar bicho</F></Frame>;
  return <Frame title="O que aconteceu?"><div className="gr">{EVENTS.map(([f, a, i, l]) => <F key={f} f={f} a={a} className=""><Icon name={i} />{l}</F>)}</div><h3>Cadastrar</h3><div className="pls">{NEW.map(([f, l]) => <F key={f} f={f}>{l}</F>)}</div></Frame>;
}
/** After a visit: what else came out of it, each step coming back here. */
function AfterVisit({ id }: { id: string }) {
  const { s, did } = useApp(), v = by(s.visits, id);
  if (!v) return null;
  const steps: [string, IconName, string, string, string][] = [['remedio', 'pill', 'Remédio receitado', 'Com horários e valor', 'Guardado. Toque para outro'], ['vacina', 'vac', 'Dose aplicada', 'Vacina ou remédio de verme e pulga', 'Guardada. Toque para outra'], ['doc', 'cam', 'Exame ou receita', 'Foto ou PDF', 'Guardada. Toque para outra']];
  return (
    <Frame title="O que mais saiu da consulta?"><p className="mut">A ida {of(pet(s, v.pet))} já está salva.</p>
      <Ul>{steps.map(([f, icon, t, hint, ok]) => <li key={f}><Item data={{ 'data-f': f, 'data-a': `p:${v.pet}` }} onClick={() => openForm(f, `p:${v.pet}`, { next: { menu: `c:${id}` } })} icon={did[f] ? 'check' : icon} title={t} sub={did[f] ? ok : hint} /></li>)}</Ul><button type="button" className="btn p" data-close>Concluir</button></Frame>
  );
}
function AfterSymptom({ id }: { id: string }) {
  const { s } = useApp(), x = by(s.syms, id), report = useReport();
  if (!x) return null;
  return (
    <Frame title="Anotado. E agora?"><p className="mut">{x.kinds.join(', ') || x.note}, {nameOf(s, x.pet)}</p>
      <Ul><li><Item f={['consulta', `p:${x.pet}:${x.id}`]} icon="cal" title="Marcar consulta" sub="Bicho e motivo já preenchidos" /></li><li><Item data={{ 'data-rep': x.pet }} onClick={() => { closeSheet(); report(x.pet); }} icon="note" title="Vou ao veterinário agora" sub="Abre o relatório para mostrar" /></li></Ul>
      <CallClinic id={x.pet} /><button type="button" className="btn p" data-close>Só anotar</button></Frame>
  );
}
function Yesterday() {
  const left = yesterday(useApp().s);
  const mark = (list: TodayTask[]) => { change((d) => { list.forEach((t) => markDone(d, t, at(ago(1), t.time).getTime())); return list.length > 1 ? 'Ontem completo' : `Feito ontem às ${list[0].time}`; }); if (!yesterday(getApp().s).length) closeSheet(); };
  return (
    <Frame title="Ontem, sem marcar"><p className="mut">Toque no que foi feito. Fica registrado no horário de ontem.</p><div className="ks">{left.map((t) => <TaskRow key={t.key} t={t} who flat onMark={() => mark([t])} />)}</div>
      <div className="save"><button type="button" className="btn p" data-yall onClick={() => mark(left)}>Tudo foi feito</button><button type="button" className="btn" data-skip onClick={() => { closeSheet(); change((d) => { d.skip = ago(1); return 'Ontem dispensado'; }); }}>Dispensar o resto</button></div></Frame>
  );
}
/** The file lives only here: it opens from memory, nothing is sent. */
const PdfLinks = ({ data, name }: { data: string; name: string }) => <div className="two2"><button type="button" className="btn p" data-pdf="abrir" onClick={() => { if (!openPdf(data)) savePdf(data, name); }}>Abrir PDF</button><button type="button" className="btn" data-pdf="baixar" onClick={() => { savePdf(data, name); }}>Baixar</button></div>;
function Picture({ id }: { id: string }) {
  const { s } = useApp(), d = by(s.docs, id);
  if (!d) return null;
  return <Frame title={d.title || d.kind}>{isPdf(d.img) ? <PdfLinks data={d.img} name={`${d.title || d.kind} ${pet(s, d.pet)?.name ?? ''} ${d.date}.pdf`} /> : <img className="vw" src={d.img} alt={d.title || d.kind} />}<p className="mut">{d.kind} {of(pet(s, d.pet))}, {fd(d.date)}</p><div className="two2"><F f="doc" a={`e:${id}`} className="btn">Editar</F><button type="button" className="btn" data-del="docs" data-a={id} onClick={() => { closeSheet(); remove('docs', id); }}><Icon name="trash" />Apagar</button></div></Frame>;
}
function LateDose({ id }: { id: string }) {
  const { s } = useApp(), v = by(s.vax, id);
  if (!v) return null;
  return (
    <Frame title={`${v.name} ${of(pet(s, v.pet))}`}><p className="mut">A data anotada passou {rel(v.next)}, em {fd(v.next)}.</p>
      <Ul><li><Item f={['vacina', `v:${id}`]} icon="vac" title="Registrar dose" /></li><li><Item f={['consulta', `p:${v.pet}`]} icon="vet" title="Marcar consulta" /></li><li><Item f={['vacina', `e:${id}`]} icon="edit" title="Corrigir a data anotada" /></li></Ul><CallClinic id={v.pet} /></Frame>
  );
}
export function Menu({ k }: { k: string }) {
  const [name, id = ''] = k.split(':');
  switch (name) {
    case 'c': return <AfterVisit id={id} />;
    case 's': return <AfterSymptom id={id} />;
    case 'd': return <Picture id={id} />;
    case 'v': return <LateDose id={id} />;
    case 'ontem': return <Yesterday />;
    case 'ajustes': return <Frame title="Ajustes e lembretes"><Settings ask={id} /></Frame>;
    case 'agenda': return <Frame title="Levar para a agenda"><CalendarSheet /></Frame>;
    case 'instalar': return <Frame title="Instalar o Fucim"><InstallSheet /></Frame>;
    case 'novidades': return <Frame title="Novidades"><News /></Frame>;
    case 'sobre': return <Frame title="Sobre o app"><About /><div><F f="ajustes">Abrir ajustes</F></div></Frame>;
    default: return <Register />;
  }
}
