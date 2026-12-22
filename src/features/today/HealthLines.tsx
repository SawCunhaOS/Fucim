import { useNavigate } from 'react-router';
import { dueText } from '@/app/labels';
import { A, Call, F, M } from '@/app/parts';
import { setUi, useApp } from '@/app/store';
import { birthWindow, pregnancy, windowText } from '@/shared/lib/breeding';
import { soon, urgent, type Due } from '@/shared/lib/care';
import { clinicOfVisit } from '@/shared/lib/clinics';
import { diff, rel } from '@/shared/lib/dates';
import { petUrl } from '@/shared/lib/routes';
import { pl } from '@/shared/lib/text';

export function useReport() {
  const go = useNavigate();
  return (id: string) => { setUi({ report: id }); void go('/relatorio'); };
}
function DueLine({ d }: { d: Due }) {
  const { s } = useApp(), report = useReport(), n = diff(d.date);
  if (d.visit && n === 0) return (
    <div className="w no"><p><b>Consulta hoje{d.time ? ` às ${d.time}` : ''}</b><small>{d.t}</small></p>
      <span className="r2"><Call c={clinicOfVisit(s, d.visit)} /><button type="button" className="lk" data-rep={d.pet} onClick={() => report(d.pet)}>Relatório</button><F f="consulta" a={`f:${d.visit.id}`}>Já foi</F></span></div>
  );
  if (n >= 0) return <div className="w"><p>{dueText(d)}</p></div>;
  return (
    <div className="w no"><p className="lt">{dueText(d)}</p>
      {d.visit ? <span className="r2"><F f="consulta" a={`f:${d.visit.id}`}>Já foi</F><F f="consulta" a={d.visit.id}>Remarcar</F></span> : <M k={`v:${d.vax!.id}`}>Resolver</M>}</div>
  );
}
function PregnancyLine({ id }: { id: string }) {
  const { s } = useApp(), g = pregnancy(s, id);
  if (!g) return null;
  const w = birthWindow(s, g), late = !!w && diff(w[1]) < 0;
  return <div className={`w ${late ? 'no' : ''}`}><p>{late ? `Parto previsto passou ${rel(w[1])}` : w && diff(w[0]) <= 0 ? 'O parto pode ser a qualquer momento' : `Gestação de ${pl(-diff(g.date), 'dia', 'dias')}${w ? `, parto ${windowText(s, g)}` : ''}`}</p><A className="lk" to={petUrl(id, 'cruzamento')}>Ver</A></div>;
}
export const hasHealth = (s: ReturnType<typeof useApp>['s'], id: string) => !!pregnancy(s, id) || urgent(s, id).length > 0 || !!soon(s, id);
/** One line per date: today's visit, then what is overdue, up to three. */
export function HealthLines({ id }: { id: string }) {
  const { s } = useApp(), now = urgent(s, id), next = soon(s, id);
  return (
    <><PregnancyLine id={id} />
      {now.length ? now.slice(0, 3).map((d) => <DueLine key={(d.vax ?? d.visit)!.id} d={d} />) : next && <DueLine d={next} />}
      {now.length > 3 && <div className="w"><p>Mais {pl(now.length - 3, 'data', 'datas')}</p><A className="lk" to={petUrl(id, 'saude')}>Ver</A></div>}</>
  );
}
