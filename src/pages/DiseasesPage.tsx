import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { Add, Call, F, Head, Item, Sec, tone, useClinic } from '@/app/parts';
import { useApp } from '@/app/store';
import { useReport } from '@/features/today/HealthLines';
import { pet } from '@/shared/lib/care';
import { EMERGENCY, ILL_STATES, MANY, diseasesOf, illText, illsOf, type Disease, type Source } from '@/shared/lib/diseases';
import type { Pet } from '@/shared/lib/types';
import { petUrl } from '@/shared/lib/routes';
import { gen, join, the } from '@/shared/lib/text';
import { Icon } from '@/shared/ui/Icon';

/** Only who wrote it: the titles are technical, and many are in English. */
const who = (x: Source) => /\(([^()]+)\)$/.exec(x.titulo)?.[1] ?? x.titulo;
const Sources = ({ of }: { of: Source[] }) => <p className="sm mut src">De onde veio: {of.map((x, i) => <span key={x.url}>{i > 0 && ', '}<a href={x.url} target="_blank" rel="noopener noreferrer" title={x.titulo}>{who(x)}</a></span>)}</p>;
const Part = ({ title, children }: { title: string; children: ReactNode }) => <div><h3>{title}</h3>{children}</div>;
const Marks = ({ of }: { of: string[] }) => <ul className="mks">{of.map((x) => <li key={x}>{x}</li>)}</ul>;

/** What the person marked goes to the vet's report. */
function Mark({ d, p }: { d: Disease; p: Pet }) {
  const mine = illsOf(useApp().s, p.id).find((x) => x.k === d.k);
  if (mine) return <Item f={['doenca', `e:${mine.id}`]} icon="check" title={illText(mine)} sub="Está no relatório. Toque para mudar" />;
  return p.arq ? null : <F f="doenca" a={`p:${p.id}:${d.k}`} className="btn"><Icon name="plus" />Marcar no relatório</F>;
}
function DiseaseItem({ d, p }: { d: Disease; p: Pet }) {
  const on = illsOf(useApp().s, p.id).find((x) => x.k === d.k);
  return (
    <details className="dz" data-dz={d.k}>
      <summary><span className="m"><b>{d.nome}</b><small>{join([d.outro])}</small>{(on || d.cura === 'nao' || d.urgente || d.gente) && <span className="tgs">{on && <i className="on">{ILL_STATES.find(([k]) => k === on.st)![1]}</i>}{d.cura === 'nao' && <i className="nc">Não tem cura</i>}{d.urgente && <i className="no">Não pode esperar</i>}{d.gente && <i>Passa para gente</i>}</span>}</span><Icon name="down" /></summary>
      <div className="dzb"><p>{d.oque}</p>
        <Part title="Sinais para procurar o veterinário"><Marks of={d.sinais} /></Part>
        {d.urgencia && <p className="wn"><b>Quando correr:</b> {d.urgencia}</p>}
        <Part title="Tem cura?"><p>{d.curatxt}</p></Part>
        <Part title="Como prevenir"><p>{d.prevenir}</p></Part>
        {d.risco.length > 0 && <Part title="Quem tem mais chance"><Marks of={d.risco} /></Part>}
        {d.gentetxt && <Part title="Passa para gente?"><p>{d.gentetxt}</p></Part>}
        <Mark d={d} p={p} /><Sources of={d.fontes} /></div>
    </details>
  );
}

/** What each species may have, how to prevent it and when to run to the vet. The same text for every pet of the species. */
export function DiseasesPage() {
  const { id = '' } = useParams(), { s } = useApp(), p = pet(s, id), clinic = useClinic(id), report = useReport();
  if (!p) return <Navigate to="/bichos" replace />;
  const all = diseasesOf(p.sp), now = EMERGENCY[p.sp];
  if (!all.length) return <Navigate to={petUrl(id, 'saude')} replace />;
  return (
    <div className="in pc" style={tone(p.col)}><Head title={`Doenças em ${MANY[p.sp]}`}>Abra uma doença para conhecer e, se quiser, marcar no relatório do veterinário. Ter um sinal não quer dizer que {the(p)} tem a doença: só o veterinário descobre.</Head>
      {now && <Sec id="agora" title="Procure ajuda na hora se"><div className="now"><Marks of={now.sinais} /><div className="acts"><Call c={clinic} className="btn p" named /><button type="button" className="btn" data-rep={id} onClick={() => report(id)}>Relatório {gen(p, 'dela', 'dele', 'dele')}</button></div><Sources of={now.fontes} /></div></Sec>}
      {([['nao', 'Não têm cura'], ['pode', 'Podem ter cura']] as const).map(([c, title]) => <Sec key={c} id={`cura-${c}`} title={title} right={c === 'nao' && !p.arq && <Add f="doenca" a={`p:${id}`}>Outra</Add>}>{all.filter((d) => d.cura === c).map((d) => <DiseaseItem key={d.k} d={d} p={p} />)}</Sec>)}
      <p className="mut sm" style={{ margin: '24px 4px 0' }}>Texto geral, igual para todos os {MANY[p.sp]}, e não uma lista completa. O Fucim não descobre doença nem indica remédio. Na dúvida, fale com o veterinário. Algumas fontes estão em inglês.</p></div>
  );
}
