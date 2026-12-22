import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { careIcon, taskText } from '@/app/labels';
import { ClinicItem, Days } from '@/app/lists';
import { A, Add, CapBody, Empty, F, Fold, Item, Lines, M, Sec, Ul, tone, useClinic } from '@/app/parts';
import { change, remove, setUi, useApp } from '@/app/store';
import { SUGGESTED } from '@/features/forms/common';
import { CostTypes } from '@/features/money/CostTypes';
import { HealthLines, hasHealth, useReport } from '@/features/today/HealthLines';
import { TaskRow } from '@/features/today/TaskRow';
import { breedingSummary } from '@/shared/lib/breeding';
import { currentDoses, due, foodDays, lastCare, pending, pet, today, tomorrow, usedOn } from '@/shared/lib/care';
import { ago, diff, fd, list, month, rel, relTs } from '@/shared/lib/dates';
import { isPdf } from '@/shared/lib/download';
import { MANY, diseasesOf, illText, illsOf } from '@/shared/lib/diseases';
import { history } from '@/shared/lib/history';
import { sharesOf, total } from '@/shared/lib/money';
import { castText, waysOf } from '@/shared/lib/report';
import { petUrl, type PetTab } from '@/shared/lib/routes';
import { and, brl, by, cap, gen, has, join, nf, of, pl, plain, weight } from '@/shared/lib/text';
import { SPECIES, type Med, type Pet, type State, type Vax, type Visit } from '@/shared/lib/types';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { CastCard } from './CastCard';
import { Spark, WeightChart } from './Chart';

const weightsOf = (s: State, id: string) => s.w.filter((w) => w.pet === id).sort((a, b) => a.date.localeCompare(b.date));
const Tile = ({ to, icon, big, small, sec, tint, extra }: { to: string; icon: IconName; big: ReactNode; small: ReactNode; sec?: string; tint?: boolean; extra?: ReactNode }) => <A className={`tl ${tint ? 'tn' : ''}`} to={to} sec={sec}><Icon name={icon} />{extra}<b className="num">{big}</b><span>{small}</span></A>;
const FoldLine = (p: { k: string; more: string; less: string }) => <p style={{ paddingBlock: 6 }}><Fold {...p} /></p>;

/** `kind`: only one type of document, as the exams in Health. */
export function DocsRow({ p, kind }: { p: Pet; kind?: string }) {
  const { s } = useApp(), docs = s.docs.filter((d) => d.pet === p.id && (!kind || d.kind === kind)).sort((a, b) => b.date.localeCompare(a.date));
  return <><div className="docs">{!p.arq && <F f="doc" a={`p:${p.id}${kind ? `:${kind}` : ''}`} className=""><span className="ad"><Icon name="cam" /></span>Adicionar</F>}{docs.map((d) => <M key={d.id} k={`d:${d.id}`} className="">{isPdf(d.img) ? <span className="ad pdf"><Icon name="note" />PDF</span> : <img src={d.img} alt="" />}{d.title || d.kind}<small>{fd(d.date)}</small></M>)}</div>{!docs.length && p.arq && <Empty>Nenhum documento guardado.</Empty>}</>;
}

function Now({ p }: { p: Pet }) {
  const { s } = useApp(), mine = today(s).filter((t) => t.pet === p.id), now = mine.filter((t) => !t.later || t.log), next = mine.find((t) => !t.log && t.later), start = tomorrow(s, p.id);
  if (!mine.length && !start && !hasHealth(s, p.id)) return <div className="cd"><Empty f="plano" a={p.id} action="Criar rotina">Sem horários de refeição.</Empty></div>;
  const line = !mine.length ? (start ? `Começa amanhã às ${start.time}` : 'Sem horários') : next ? `Próximo: ${taskText(s, next)[0].replace('Dar ', '')}, ${next.time}` : mine.some(pending) ? '' : 'Tudo feito hoje';
  return <div className="b pc" style={tone(p.col)}>{now.length > 0 && <div className="ks" style={{ margin: 0 }}>{now.map((t) => <TaskRow key={t.key} t={t} />)}</div>}<HealthLines id={p.id} />{line && <div className="w" style={{ background: 'none' }}><p>{line}</p></div>}</div>;
}

export function Summary({ p }: { p: Pet }) {
  const { s } = useApp(), go = useNavigate(), report = useReport(), id = p.id, l = !p.arq, clinic = useClinic(id), u = (t: PetTab) => petUrl(id, t);
  const next = due(s).find((d) => d.pet === id), plans = s.plan.filter((x) => x.pet === id), grams = plans.reduce((a, x) => a + x.g * list(x.times).length, 0), food = by(s.foods, plans[0]?.food), days = food ? foodDays(s, food) : null;
  const visit = s.visits.filter((v) => v.pet === id && v.done).sort((a, b) => b.date.localeCompare(a.date))[0], sym = s.syms.filter((x) => x.pet === id).sort((a, b) => b.date.localeCompare(a.date))[0], weights = weightsOf(s, id), kg = weights.at(-1), year = sharesOf(s, id).filter((e) => e.date >= month(11));
  return (
    <>{l && <Sec id="agora" title="Hoje" raw><Now p={p} /></Sec>}
      <button type="button" className="cap pc" style={{ ...tone(p.col), border: 0, textAlign: 'left' }} data-rep={id} onClick={() => report(id)}><CapBody icon="note" title="Relatório para o veterinário" sub="Vacinas, sintomas, remédios e peso em uma página" /></button>
      <div className="bento">
        <Tile to={u('saude')} icon="vac" tint sec={next?.visit ? 'marcadas' : 'vacinas'} big={next ? next.t.split(' e ')[0] : 'Em dia'} small={next ? <span className={diff(next.date) < 0 ? 'lt' : ''}>{diff(next.date) < 0 ? 'venceu ' : ''}{rel(next.date)}</span> : 'sem datas marcadas'} />
        <Tile to={u('saude')} icon="scale" sec="peso" extra={<Spark list={weights.slice(-8)} />} big={kg ? weight(kg.kg) : 'Sem peso'} small={kg ? `em ${fd(kg.date)}` : 'registre a primeira medida de peso'} />
        <Tile to={u('rotina')} icon="bowl" big={grams ? `${nf(grams)} g por dia` : 'Sem rotina'} small={days !== null ? `ração para ${pl(days, 'dia', 'dias')}` : 'comida'} />
        <Tile to={u('gastos')} icon="wallet" big={brl(total(year))} small="em 12 meses" />
        <Tile to={u('saude')} icon="vet" sec="vet" big={visit ? cap(rel(visit.date)) : 'Nenhuma ida'} small={visit ? `última ida: ${visit.reason.toLowerCase()}` : 'ao veterinário'} />
        <Tile to={u('saude')} icon="note" sec="sintomas" big={sym ? sym.kinds[0] || 'Observação' : 'Sem sintomas'} small={sym ? `anotado ${rel(sym.date)}` : 'nada anotado'} />
      </div>
      <Sec id="clinica" title="Clínica" right={l && <F f="clinica" a={`p:${id}`}>{clinic ? 'Trocar' : <><Icon name="plus" />Clínica</>}</F>}>{clinic ? <Ul><ClinicItem c={clinic} /></Ul> : <Empty>{l ? 'Nenhuma clínica informada.' : 'Não informada.'}</Empty>}</Sec>
      <A className="cap pc" style={tone(p.col)} to={petUrl(id, 'bem-estar')}><CapBody icon="heart" title="Bem-estar" sub="Água, conforto, saúde, brincadeira e sossego" /></A>
      <CastCard p={p} />
      {p.rep && <A className="cap pc" style={tone(p.col)} to={petUrl(id, 'cruzamento')}><CapBody icon="heart" title="Cruzamento" sub={breedingSummary(s, p)} /></A>}
      <Sec id="docs" title="Exames, fotos e documentos" raw><DocsRow p={p} /></Sec>
      <Sec id="dados" title="Cadastro"><Facts p={p} /><div className="acts" style={{ paddingBottom: 10 }}><F f="pet" a={id} className="btn">Editar</F>
        {l && !p.rep && p.cast !== 'Sim' && <button type="button" className="btn" data-repon={id} onClick={() => { change((d) => { pet(d, id)!.rep = '1'; return 'Cruzamento ligado'; }); void go(petUrl(id, 'cruzamento')); }}>Acompanhar cruzamento</button>}
        {l && <button type="button" className="btn" data-del="pets" data-a={id} onClick={() => { remove('pets', id); void go('/bichos'); }}>Arquivar</button>}</div></Sec></>
  );
}
export const Facts = ({ p }: { p: Pet }) => <dl>{([['Espécie', SPECIES[p.sp]], ['Raça', p.breed], ['Sexo', p.sex], ['Nascimento', p.birth && fd(p.birth)], ['Castração', castText(p)], ['Microchip', p.chip], ['RG Animal', p.rg], ['Alergias', p.al]] as const).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b || 'Não informado'}</dd></div>)}</dl>;

function DoseItem({ v, l }: { v: Vax; l: boolean }) {
  const n = v.next ? diff(v.next) : 0;
  const next = !v.next ? 'Sem próxima data' : !l ? `Próxima anotada para ${fd(v.next)}` : n < 0 ? `Venceu ${rel(v.next)}` : `Próxima ${rel(v.next)}, ${fd(v.next)}`;
  return <li className="rw"><Item f={['vacina', `e:${v.id}`]} icon="vac" title={v.name} sub={<Lines of={[<span key="n" className={v.next && n < 0 && l ? 'lt' : ''}>{next}</span>, has(v.cada) && `Repete a cada ${v.cada} dias`, `Última em ${fd(v.date)}${has(v.price) ? `, ${brl(v.price)}` : ''}`]} />} />{l && v.next && n <= 15 && <F f="vacina" a={`v:${v.id}`}>Nova dose</F>}</li>;
}
function VisitItem({ x, l }: { x: Visit; l: boolean }) {
  const sum = (x.cost || 0) + (x.extra || 0), late = !x.done && l && diff(x.date) < 0;
  return <li><Item f={['consulta', x.id]} icon="vet" title={x.reason} sub={<Lines of={[<span key="d" className={late ? 'lt' : ''}>{x.kind}, {fd(x.date)}{x.time ? ` às ${x.time}` : ''}{x.done || !l ? '' : late ? ', a data passou' : `, ${rel(x.date)}`}</span>, x.done && has(x.cost) && <b key="c" style={{ display: 'inline', color: 'var(--ink)' }}>{sum ? brl(sum) : 'Sem custo'}</b>, join([x.clinic, x.vet]), x.notes]} />} /></li>;
}
const MedItem = ({ x, l }: { x: Med; l: boolean }) => {
  const on = usedOn(x, ago(0));
  return <li className="rw"><Item f={['remedio', x.id]} icon="pill" title={x.name} sub={<Lines of={[`${x.dose}, às ${and(list(x.times))}`, `${on ? 'Em uso' : x.start > ago(0) ? 'Vai começar' : 'Encerrado'}${x.end ? `, até ${fd(x.end)}` : ', sem data para acabar'}`, x.obs]} />} />{l && on && <F f="dose" a={x.id}>Dei</F>}</li>;
};

export function Health({ p }: { p: Pet }) {
  const { s, ui } = useApp(), id = p.id, l = !p.arq, own = (x: { pet: string }) => x.pet === id, newest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date);
  const doses = currentDoses(s).filter(own).sort((a, b) => (a.next || '9').localeCompare(b.next || '9')), visits = s.visits.filter(own).sort(newest), booked = visits.filter((v) => !v.done).reverse(), done = visits.filter((v) => v.done), year = done.filter((v) => v.date >= ago(365));
  const meds = s.meds.filter(own).sort((a, b) => (b.end || '9').localeCompare(a.end || '9')), current = meds.filter((m) => m.start > ago(0) || usedOn(m, ago(0))), old = meds.length - current.length, shown = ui.fold[`m-${id}`] ? meds : current;
  const ills = illsOf(s, id), syms = s.syms.filter(own).sort((a, b) => (b.date + (b.time ?? '')).localeCompare(a.date + (a.time ?? ''))), weights = weightsOf(s, id), kg = weights.at(-1), right = (node: ReactNode) => l && node;
  return (
    <><A className="cap pc" style={tone(p.col)} to={petUrl(id, 'caderneta')} sec="book"><CapBody icon="book" title="Caderneta de vacinação" sub={pl(s.vax.filter(own).length, 'dose registrada', 'doses registradas')} /></A>
      {diseasesOf(p.sp).length > 0 && <A className="cap pc" style={tone(p.col)} to={petUrl(id, 'doencas')}><CapBody icon="note" title={`Doenças em ${MANY[p.sp]}`} sub="Conheça e marque para o veterinário ver" /></A>}
      <div className="g2">
        {(ills.length > 0 || diseasesOf(p.sp).length === 0) && <Sec id="doencas" title="Doenças marcadas" right={right(<Add f="doenca" a={`p:${id}`}>Outra</Add>)}>{ills.length ? <Ul>{ills.map((x) => <li key={x.id}><Item f={['doenca', `e:${x.id}`]} icon="note" title={x.name} sub={<Lines of={[illText(x), x.date && `Desde ${fd(x.date)}`, x.fim && `Curado em ${fd(x.fim)}`, x.note]} />} /></li>)}</Ul> : <Empty>Nenhuma marcada.</Empty>}</Sec>}
        {booked.length > 0 && <Sec id="marcadas" title="Consultas marcadas" right={right(<Add f="consulta" a={`p:${id}`}>Consulta</Add>)}><Ul>{booked.map((x) => <VisitItem key={x.id} x={x} l={l} />)}</Ul></Sec>}
        <Sec id="remedios" title="Remédios" right={right(<Add f="remedio" a={`p:${id}`}>Remédio</Add>)}>{shown.length ? <Ul>{shown.map((x) => <MedItem key={x.id} x={x} l={l} />)}</Ul> : <Empty>{meds.length ? 'Nenhum em uso agora.' : 'Nenhum remédio cadastrado.'}</Empty>}{old > 0 && <FoldLine k={`m-${id}`} more={pl(old, 'encerrado', 'encerrados')} less="Só os em uso" />}</Sec>
        <Sec id="vacinas" title="Vacinas, vermes e pulgas" right={right(<Add f="vacina" a={`p:${id}`}>Dose</Add>)}>{doses.length ? <Ul>{doses.map((v) => <DoseItem key={v.id} v={v} l={l} />)}</Ul> : <Empty>Nada registrado ainda.</Empty>}</Sec>
        <Sec id="vet" title="Veterinário" right={right(<Add f="consulta" a={`d:${id}`}>Ida</Add>)}>{year.length > 0 && <p className="mut sm" style={{ paddingTop: 10 }}>{pl(year.length, 'ida', 'idas')} em 12 meses, {brl(year.reduce((a, v) => a + (v.cost || 0) + (v.extra || 0), 0))}</p>}
          {done.length ? <Ul>{(ui.fold[`v-${id}`] ? done : done.slice(0, 3)).map((x) => <VisitItem key={x.id} x={x} l={l} />)}</Ul> : <Empty>Nenhuma ida registrada.</Empty>}{done.length > 3 && <FoldLine k={`v-${id}`} more={`Todas as ${done.length}`} less="Só as 3 últimas" />}</Sec>
        <Sec id="sintomas" title="Diário de sintomas" right={right(<Add f="sintoma" a={`p:${id}`}>Sintoma</Add>)}>{syms.length ? <Ul>{(ui.fold[`y-${id}`] ? syms : syms.slice(0, 3)).map((x) => <li key={x.id}><Item f={['sintoma', `e:${x.id}`]} icon="note" title={x.kinds.join(', ') || 'Observação'} sub={<Lines of={[`${fd(x.date)}${x.time ? ` às ${x.time}` : ''}`, x.note]} />} /></li>)}</Ul>
          : <Empty>Nada anotado. Registre vômito, falta de apetite ou o que mudar, para contar ao veterinário.</Empty>}{syms.length > 3 && <FoldLine k={`y-${id}`} more={`Todos os ${syms.length}`} less="Só os 3 últimos" />}</Sec>
        <Sec id="exames" title="Exames" raw><DocsRow p={p} kind="Exame" /></Sec>
        <Sec id="peso" title="Peso" right={right(<Add f="peso" a={id}>Peso</Add>)}>{kg ? <><p style={{ paddingTop: 10 }}><span className="mid num">{weight(kg.kg)}</span> <span className="mut sm">em {fd(kg.date)}</span></p><WeightChart list={weights} /></> : <Empty>Nenhuma medida de peso ainda.</Empty>}</Sec>
      </div></>
  );
}

export function RoutineTab({ p }: { p: Pet }) {
  const { s } = useApp(), id = p.id, l = !p.arq, plans = s.plan.filter((x) => x.pet === id), care = s.care.filter((c) => c.pet === id), ways = waysOf(p), meds = s.meds.filter((m) => m.pet === id && usedOn(m, ago(0))), ideas = SUGGESTED[p.sp].filter((n) => !care.some((c) => plain(c.name) === plain(n))).slice(0, 5);
  return (
    <><div className="g2">
      <Sec id="jeito" title={`O jeito ${gen(p, 'dela', 'dele', 'dele')}`} right={l && <F f="jeito" a={id}>{ways.length ? 'Editar' : <><Icon name="plus" />Contar</>}</F>}>{ways.length ? <dl className="jt">{ways.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl> : <Empty>Medos, manias e o que pode comer. Ajuda quem for cuidar no seu lugar.</Empty>}</Sec>
      <Sec id="comida" title="Comida">{plans.length ? <Ul>{plans.map((x) => <li key={x.food}><Item f={['plano', id]} icon="bowl" title={by(s.foods, x.food)?.name ?? 'Comida removida'} sub={`${nf(x.g)} g por refeição, às ${and(list(x.times))}`} right={`${nf(x.g * list(x.times).length)} g/dia`} /></li>)}</Ul> : <Empty f={l ? 'plano' : undefined} a={id} action="Criar rotina">Sem horários de refeição.</Empty>}</Sec>
      <Sec id="cuidados" title="Água, passeio e outros" right={l && <Add f="rotina" a={`p:${id}`}>Cuidado</Add>}>
        {care.length ? <Ul>{care.map((c) => { const t = lastCare(s, id, c.name); return <li key={c.id} className="rw"><Item f={['rotina', c.id]} icon={careIcon(c.name)} title={c.name} sub={<Lines of={[`${c.every > 1 ? `A cada ${c.every} dias` : 'Todo dia'}, às ${and(list(c.times))}`, t > 0 && `Última vez ${relTs(t)}`, c.how]} />} /></li>; })}</Ul> : <Empty>Nada na rotina. Trocar a água, brincar e passear aparecem em Hoje quando chega a hora.</Empty>}
        {l && ideas.length > 0 && <div className="sg2"><p className="sm mut">Costuma fazer também?</p><div className="pls">{ideas.map((n) => <Add key={n} f="rotina" a={`p:${id}:${n}`}>{n}</Add>)}</div></div>}</Sec>
      {meds.length > 0 && <Sec id="rem" title="Remédios em uso"><Ul>{meds.map((x) => <MedItem key={x.id} x={x} l={l} />)}</Ul></Sec>}
    </div><p className="mut sm" style={{ margin: '16px 4px 0' }}>Mudanças valem a partir de agora. O que já foi registrado não muda.</p></>
  );
}

export function Costs({ p }: { p: Pet }) {
  const { s } = useApp(), go = useNavigate(), items = sharesOf(s, p.id).filter((e) => e.date >= month(11));
  return (
    <><section className="cd pd" style={{ marginTop: 12 }}><p className="mut">Em 12 meses</p><p className="big num" id="pt">{brl(total(items))}</p><p className="mut sm" style={{ marginTop: 6 }}>Inclui a parte {of(p)} na ração e na areia.</p>
      <div className="acts"><button type="button" className="btn" data-pg={p.id} onClick={() => { setUi({ pet: p.id, per: '12' }); void go('/gastos/relatorio'); }}>Ver todos os gastos</button></div></section>
      <Sec id="gastos" title="Por tipo">{items.length ? <CostTypes items={items} /> : <Empty>Nenhum gasto ainda.</Empty>}</Sec></>
  );
}
export function HistoryTab({ p }: { p: Pet }) {
  const { s, ui } = useApp(), go = useNavigate(), all = history(s, p.id), max = ui.shown[p.id] ?? 7, n = new Set(all.map((e) => e.day)).size;
  if (!n) return <section className="z"><div className="cd"><Empty>Nenhum registro ainda.</Empty></div></section>;
  return <><Days entries={all} max={max} folded /><div className="acts">{n > max && <button type="button" className="btn" data-hmore={p.id} onClick={() => setUi({ shown: { ...ui.shown, [p.id]: max + 7 } })}>Mais dias</button>}<button type="button" className="btn" data-hist={p.id} onClick={() => { setUi({ pet: p.id, type: 'tudo', q: '' }); void go('/historico'); }}>Buscar e filtrar</button></div></>;
}
