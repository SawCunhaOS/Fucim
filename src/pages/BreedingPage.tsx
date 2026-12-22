import type { ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { A, Add, Avatar, Call, Empty, F, Fold, Head, Item, Lines, Ring, Sec, Ul, tone, useClinic } from '@/app/parts';
import { change, useApp } from '@/app/store';
import { CHECKLIST, birthWindow, heatsOf, matingsOf, openMating, partner, pregnancy, pupsOf, pupsText, windowText } from '@/shared/lib/breeding';
import { overdue, pet } from '@/shared/lib/care';
import { between, diff, dm, fd, rel } from '@/shared/lib/dates';
import { petUrl } from '@/shared/lib/routes';
import { and, brl, by, gen, has, join, nf, of, pl } from '@/shared/lib/text';
import type { Pet, Pup } from '@/shared/lib/types';
import { Icon } from '@/shared/ui/Icon';

/** What is going on now: what is missing on the record, a pregnancy, or a mating to confirm. */
function Now({ p }: { p: Pet }) {
  const { s } = useApp(), clinic = useClinic(p.id), g = pregnancy(s, p.id), o = openMating(s, p.id);
  if (!p.sex) return <div className="cd"><Empty f="pet" a={p.id} action="Abrir cadastro">Informe se é fêmea ou macho para acompanhar cio e cruza.</Empty></div>;
  if (p.cast === 'Sim') return <div className="cd"><Empty f="pet" a={p.id} action="Conferir cadastro">{p.name} está como {gen(p, 'castrada', 'castrado', 'castrado')} no cadastro.</Empty></div>;
  const box = { ...tone(p.col), padding: 16 };
  if (g) {
    const w = birthWindow(s, g), n = -diff(g.date);
    return (
      <div className="b pc" style={box}><div className="gest"><Ring v={(n / (w ? Math.max(1, between(g.date, w[1])) : 65)) * 100} big={Math.max(0, n)} small="dias" />
        <div><h3>Gestação confirmada</h3><p>{w ? `Parto ${windowText(s, g)}` : 'Sem data prevista'}</p><p className="sm mut">{g.prev ? 'Data dada pelo veterinário.' : w ? 'Estimativa contada da cruza. O exame dá a data certa.' : 'Peça a previsão ao veterinário.'}</p></div></div>
        {w && diff(w[1]) < 0 && <div className="w no" style={{ marginTop: 12 }}><p className="lt">A data prevista passou {rel(w[1])}. Fale com o veterinário.</p></div>}
        <div className="acts"><F f="parto" a={g.id} className="btn p">Registrar nascimento</F><Call c={clinic} className="btn" /><F f="conf" a={g.id}>Mudar previsão</F></div></div>
    );
  }
  if (!o) return null;
  return (
    <div className="b pc" style={box}><h3>Cruza {rel(o.date)}, com {partner(s, o, p.id)}</h3><p className="mut" style={{ marginTop: 4 }}>{birthWindow(s, o) ? `Se houve gestação, o parto seria ${windowText(s, o)}.` : 'Pergunte ao veterinário quando dá para confirmar.'}</p>
      <div className="acts"><F f="conf" a={o.id} className="btn p">O veterinário confirmou</F><button type="button" className="btn" data-nao={o.id} onClick={() => change((d) => { by(d.cruz, o.id)!.st = 'nao'; return 'Anotado: não houve gestação'; })}>Não houve gestação</button></div></div>
  );
}
function PupItem({ f }: { f: Pup }) {
  const { s } = useApp(), w = s.fw.filter((x) => x.fil === f.id).sort((a, b) => a.date.localeCompare(b.date)), a = w.at(-1), b = w.at(-2);
  const place = { casa: 'Ficou em casa', lar: `Novo lar${f.quem ? `: ${f.quem}` : ''}${f.ddata ? `, ${fd(f.ddata)}` : ''}`, perda: 'Faleceu', '': 'Na ninhada' }[f.dest];
  return <li><Item f={['filhote', f.id]} icon={f.dest === 'perda' ? 'heart' : 'paw'} title={f.name} sub={<Lines of={[join([f.sexo, f.marca]) || 'Sexo e marca não informados', place]} />} right={a && <Lines of={[`${nf(a.g, 0)} g`, b && <span key="d" className={a.g < b.g ? 'lt' : 'mut'} style={{ fontSize: 14 }}>{a.g >= b.g ? '+' : '−'}{nf(Math.abs(a.g - b.g), 0)} g</span>]} />} /></li>;
}
const Parent = ({ label, q, name }: { label: string; q?: Pet; name?: string }) => (q ? <A to={petUrl(q.id)}><Avatar p={q} /><span><small>{label}</small><b>{q.name}</b></span></A> : <span><span><small>{label}</small><b>{name || 'Não informado'}</b></span></span>);

export function BreedingPage() {
  const { id = '' } = useParams(), { s, ui } = useApp(), go = useNavigate(), p = pet(s, id);
  if (!p) return <Navigate to="/bichos" replace />;
  const l = !p.arq, fertile = p.cast !== 'Sim', heats = heatsOf(s, id), matings = matingsOf(s, id), checked = (p.chk ?? '').split(',').filter(Boolean), late = overdue(s, id).filter((d) => d.k !== 'consulta'), kids = s.pets.filter((q) => q.pai === id || q.mae === id);
  const gap = heats.length > 1 ? Math.round(between(heats[heats.length - 1].start, heats[0].start) / (heats.length - 1)) : 0;
  const check = (k: string) => { const on = checked.includes(k); change((d) => { pet(d, id)!.chk = (on ? checked.filter((x) => x !== k) : [...checked, k]).join(','); return on ? 'Desmarcado' : 'Marcado'; }, {}, 5000); };
  const detail = (k: string, hint: string): ReactNode => (k !== 'vac' ? hint : late.length ? <span className="lt">{and(late.map((d) => d.t))} com data vencida</span> : 'Nenhuma data vencida no app');
  return (
    <div className="in pc" style={tone(p.col)}><Head title={`Cruzamento ${of(p)}`}>{!matings.length && !heats.length && 'Guarde cio, cruza, gestação e filhotes no mesmo lugar.'}</Head><Now p={p} />
      <div className="g2">
        {l && !pregnancy(s, id) && <Sec id="antes" title="Antes de cruzar"><p className="sm mut" style={{ padding: '12px 0 0' }}>Para conversar com o veterinário. Marque o que já foi visto.</p><div className="ckl">{CHECKLIST.map(([k, t, hint]) => <button key={k} type="button" data-chk={k} aria-pressed={checked.includes(k)} onClick={() => check(k)}><i><Icon name="check" /></i><span><b>{t}</b><small>{detail(k, hint)}</small></span></button>)}</div></Sec>}
        {p.sex === 'Fêmea' && fertile && <Sec id="cios" title="Cio" right={l && <Add f="cio" a={`p:${id}`}>Cio</Add>}>{heats.length ? <Ul>{heats.slice(0, ui.fold[`ci-${id}`] ? undefined : 4).map((c) => <li key={c.id}><Item f={['cio', `e:${c.id}`]} icon="cal" title={`${fd(c.start)}${c.end ? ` a ${dm(c.end)}` : ''}`} sub={<Lines of={[c.end ? pl(between(c.start, c.end) + 1, 'dia', 'dias') : diff(c.start) > -30 && 'Sem data de fim', c.note]} />} /></li>)}</Ul> : <Empty>Nenhum cio anotado.</Empty>}
          {gap > 0 && <p className="sm mut" style={{ padding: '8px 0 12px' }}>Em média, {gap} dias entre um cio e outro, pelos seus registros.</p>}{heats.length > 4 && <p style={{ paddingBlock: 6 }}><Fold k={`ci-${id}`} more={`Mais ${heats.length - 4}`} less="Só os últimos" /></p>}</Sec>}
        {((p.sex && fertile) || matings.length > 0) && <Sec id="cruzas" title="Cruzas" right={l && p.sex && fertile && <Add f="cruza" a={`p:${id}`}>Cruza</Add>}>{matings.length ? <Ul>{matings.map((c) => <li key={c.id}><Item f={['cruza', `e:${c.id}`]} icon="heart" title={`Com ${partner(s, c, id)}`} right={has(c.price) && brl(c.price)}
          sub={<Lines of={[`${fd(c.date)}${c.date2 ? ` a ${dm(c.date2)}` : ''}`, c.parto ? `Nasceram ${pupsText(c.vivos || 0)}` : { sim: 'Gestação confirmada', nao: 'Não houve gestação', '': c.pet ? 'Falta confirmar' : 'Registrada' }[c.st], c.note]} />} /></li>)}</Ul> : <Empty>Nenhuma cruza anotada.</Empty>}</Sec>}
      </div>
      {matings.filter((c) => c.parto).map((c) => { const pups = pupsOf(s, c); return (
        <Sec key={c.id} id={`n-${c.id}`} title={`Ninhada de ${fd(c.parto)}`} right={l && pups.some((f) => !f.dest) ? <F f="pesof" a={c.id}><Icon name="scale" />Pesar</F> : <F f="parto" a={c.id}>Editar</F>}>
          <p className="sm mut" style={{ padding: '12px 0 0' }}>{pl(c.vivos || 0, 'nasceu vivo', 'nasceram vivos')}{c.perd ? `, ${pl(c.perd, 'perda', 'perdas')} no parto` : ''}. {diff(c.parto) > -90 && `${pl(-diff(c.parto), 'dia', 'dias')} de vida.`}</p>{pups.length ? <Ul>{pups.map((f) => <PupItem key={f.id} f={f} />)}</Ul> : <Empty>Sem filhotes nesta ninhada.</Empty>}</Sec>); })}
      <Sec id="fam" title="Família" right={l && <F f="linhagem" a={id}>Editar</F>}><div className="fam"><Parent label="Pai" q={pet(s, p.pai)} name={p.pain} /><Parent label="Mãe" q={pet(s, p.mae)} name={p.maen} />{kids.map((q) => <Parent key={q.id} label={gen(q, 'Filha', 'Filho', 'Filhote')} q={q} />)}</div>{p.ped && <p className="sm mut" style={{ paddingBottom: 12 }}>Pedigree {p.ped}</p>}</Sec>
      <p className="mut sm" style={{ margin: '20px 4px 0' }}>O Fucim registra, não orienta a cruza: o acompanhamento é do veterinário. A venda de filhotes tem regras próprias em cada estado e cidade. Confira antes.</p>
      <div className="acts"><button type="button" className="lk" data-repoff={id} onClick={() => { change((d) => { pet(d, id)!.rep = ''; return 'O histórico continua guardado'; }); void go(petUrl(id)); }}>Parar de acompanhar</button></div></div>
  );
}
