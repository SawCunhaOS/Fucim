import { useNavigate } from 'react-router';
import { dueText } from '@/app/labels';
import { Calendar, ClinicItem, DateItem } from '@/app/lists';
import { A, Add, Avatar, Empty, Fold, Head, Sec, Ul, tone } from '@/app/parts';
import { change, openForm, useApp } from '@/app/store';
import { birthWindow, windowText } from '@/shared/lib/breeding';
import { active, calm, due, live, overdue, pet, soon, today } from '@/shared/lib/care';
import { age, diff, fd, month } from '@/shared/lib/dates';
import { addBreedingExample, isExample } from '@/shared/lib/example';
import { petUrl } from '@/shared/lib/routes';
import { cap, join, kindOf, of, pl } from '@/shared/lib/text';
import type { Pet } from '@/shared/lib/types';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';

export const bringBack = (p: Pet) => change((d) => { delete pet(d, p.id)?.arq; return `${p.name} está de volta`; });

export function PetsPage() {
  const { s, ui } = useApp(), go = useNavigate(), all = today(s), pets = active(s), archived = s.pets.filter((p) => p.arq);
  const dates = due(s), late = dates.filter((d) => diff(d.date) < 0), ahead = dates.filter((d) => diff(d.date) >= 0), near = ahead.filter((d) => diff(d.date) <= 60), shown = ui.fold.datas || !near.length ? ahead : near;
  const births = s.cruz.filter((c) => c.st === 'sim' && !c.parto && live(s, c.pet) && birthWindow(s, c));
  const groups = ([['Vencidas', late], ['Este mês', ahead.filter((d) => d.date.startsWith(month(0)))], ['Depois', shown.filter((d) => !d.date.startsWith(month(0)))]] as const).filter(([, l]) => l.length);
  return (
    <div className="in"><Head title="Bichos" />
      <div className="pcs">{pets.map((p) => {
        const o = overdue(s, p.id)[0], n = o ?? soon(s, p.id);
        return <A key={p.id} className="pcard pc" to={petUrl(p.id)} style={tone(p.col)}><h2>{p.name}</h2><p>{join([kindOf(p), age(p.birth)])}</p><p className={o ? 'lt' : ''}>{n && dueText(n)}</p><span className="pt" style={{ viewTransitionName: `p-${p.id}` }}><Face look={p} sleeping={calm(s, p.id, all)} /></span></A>;
      })}<button type="button" className="pcard new" data-f="pet" data-a="" onClick={() => openForm('pet')}><Icon name="plus" />Novo bicho</button></div>
      <div className="g2">
        {pets.length > 0 && <Sec id="datas" title="Agenda" right={<Add f="consulta" a="p:">Consulta</Add>}>
          {births.length > 0 && <><h3 className="sub">Partos previstos</h3><Ul>{births.map((c) => <li key={c.id}><A className="it" to={petUrl(c.pet, 'cruzamento')}><Calendar day={birthWindow(s, c)![0]} color={pet(s, c.pet)?.col} /><span className="m"><b>Parto {of(pet(s, c.pet))}</b><small>{cap(windowText(s, c))}</small></span><Icon name="next" /></A></li>)}</Ul></>}
          {groups.map(([t, l]) => <div key={t}><h3 className="sub">{t}</h3><Ul>{l.map((d) => <DateItem key={(d.vax ?? d.visit)!.id} d={d} />)}</Ul></div>)}
          {!dates.length && <Empty>Nenhuma vacina ou consulta com data marcada.</Empty>}
          {near.length > 0 && near.length < ahead.length && <p style={{ paddingBlock: 6 }}><Fold k="datas" more={`Mais ${pl(ahead.length - near.length, 'data', 'datas')}`} less="Só 60 dias" /></p>}
        </Sec>}
        {pets.length > 0 && <Sec id="clinicas" title="Clínicas" right={<Add f="clinica">Clínica</Add>}>{s.clin.length ? <Ul>{s.clin.map((c) => <ClinicItem key={c.id} c={c} who />)}</Ul> : <Empty>Guarde o telefone para ligar com um toque.</Empty>}</Sec>}
        {isExample(s) && !pet(s, 'amora') && <p className="mut sm" style={{ margin: '20px 4px 0' }}>Quer ver cio, gestação e filhotes? <button type="button" className="lk" data-demo onClick={() => { change((d) => { addBreedingExample(d); return 'Exemplo de cruzamento incluído'; }); void go(petUrl('amora', 'cruzamento')); }}>Incluir exemplo de cruzamento</button></p>}
        {archived.length > 0 && <Sec id="arq" title="Arquivados"><Ul>{archived.map((p) => <li key={p.id} className="rw"><A className="it" to={petUrl(p.id)}><Avatar p={p} /><span className="m"><b>{p.name}</b><small>Desde {fd(p.arq!)}</small></span></A><button type="button" className="lk" data-unarq={p.id} onClick={() => bringBack(p)}>Reativar</button></li>)}</Ul></Sec>}
      </div></div>
  );
}
