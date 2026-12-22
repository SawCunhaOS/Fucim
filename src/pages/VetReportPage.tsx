import { CopyButton } from '@/app/CopyButton';
import { Empty, Faces, Head, Sec, Ul } from '@/app/parts';
import { setUi, useApp } from '@/app/store';
import { active, pet } from '@/shared/lib/care';
import { ago, fd } from '@/shared/lib/dates';
import { ILL_SOURCE } from '@/shared/lib/diseases';
import { vetReport, vetReportText } from '@/shared/lib/report';
import { of } from '@/shared/lib/text';

export function VetReportPage() {
  const { s, ui } = useApp(), p = pet(s, ui.report) ?? pet(s, ui.pet) ?? active(s)[0] ?? s.pets[0];
  if (!p) return <div className="in"><Head title="Relatório" /><div className="cd"><Empty f="pet" action="Cadastrar bicho">Cadastre um bicho para gerar o relatório.</Empty></div></div>;
  const r = vetReport(s, p);
  return (
    <div className="in"><Head title="Para o veterinário">Serve também para o hotel ou para quem vai cuidar {of(p)}.</Head><Faces value={p.id} onPick={(report) => setUi({ report })} all={false} attr="rep" />
      <div className="acts"><button type="button" className="btn p" data-print onClick={() => print()}>Imprimir ou salvar em PDF</button><CopyButton id="rep" label="Copiar como texto" text={() => vetReportText(s, p)} /></div>
      <Sec id="id" title={p.name}><dl>{r.id.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Sec>
      {r.ills.length > 0 && <Sec id="ills" title="Histórico de doenças"><p className="sm mut" style={{ paddingTop: 10 }}>{ILL_SOURCE}</p><ul className="list ilt">{r.ills.map(([name, diagnosis, ...rest], i) => <li key={i}><b>{name}</b><p>{diagnosis}</p>{rest.map((x, j) => <p key={j} className="sm mut">{x}</p>)}</li>)}</ul></Sec>}
      <div className="g2">{r.sections.map(({ title, rows }, i) => <Sec key={title} id={`r${i}`} title={title}>{rows.length ? <Ul>{rows.map((x, n) => <li key={n} style={{ paddingBlock: 10 }}><b>{x[0]}</b>{x.slice(1).filter(Boolean).map((c, j) => <p key={j} className="sm mut">{c}</p>)}</li>)}</Ul> : <Empty>Sem registros.</Empty>}</Sec>)}</div>
      <p className="mut sm" style={{ margin: '24px 4px 0' }}>Gerado em {fd(ago(0))}. Registro de quem cuida, não é documento veterinário: não substitui o veterinário nem sugere vacina ou dose.</p></div>
  );
}
