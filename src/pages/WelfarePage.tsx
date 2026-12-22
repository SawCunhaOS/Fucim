import { Navigate, useParams } from 'react-router';
import { Head, Item, Sec, Ul, tone } from '@/app/parts';
import { change, useApp } from '@/app/store';
import { CastCard } from '@/features/pet/CastCard';
import { pet } from '@/shared/lib/care';
import { of } from '@/shared/lib/text';
import { freedoms, ticked } from '@/shared/lib/welfare';
import { Icon } from '@/shared/ui/Icon';

/** The five freedoms, each with what is already recorded and what the home offers. */
export function WelfarePage() {
  const { id = '' } = useParams(), { s } = useApp(), p = pet(s, id);
  if (!p) return <Navigate to="/bichos" replace />;
  const l = !p.arq, on = ticked(p);
  const tick = (k: string) => { const had = on.includes(k); change((d) => { pet(d, id)!.be = (had ? on.filter((x) => x !== k) : [...on, k]).join(','); return had ? 'Desmarcado' : 'Marcado'; }, {}, 5000); };
  return (
    <div className="in pc" style={tone(p.col)}><Head title={`Bem-estar ${of(p)}`}>O que você já anotou e o que a casa oferece. Não é uma nota: serve para lembrar.</Head>
      <div className="g2">{freedoms(s, p).map((x, i) => (
        <Sec key={x.k} id={`be-${x.k}`} title={`${i + 1}. ${x.title}`}>
          {x.facts.length > 0 && <Ul>{x.facts.map((y) => <li key={y.title}>{l ? <Item f={y.f} icon={y.late ? 'clock' : y.ok ? 'check' : 'plus'} title={y.title} sub={<span className={y.late ? 'lt' : ''}>{y.text}</span>} /> : <div className="tx"><b>{y.title}</b><p className="sm mut">{y.text}</p></div>}</li>)}</Ul>}
          {x.ticks.length > 0 && <div className="ckl">{x.ticks.map((t) => <button key={t.k} type="button" data-be={t.k} disabled={!l} aria-pressed={on.includes(t.k)} onClick={() => tick(t.k)}><i><Icon name="check" /></i><span><b>{t.title}</b><small>{t.hint}</small></span></button>)}</div>}
        </Sec>
      ))}</div>
      <CastCard p={p} />
      <p className="mut sm" style={{ margin: '24px 4px 0' }}>Baseado nas cinco liberdades do bem-estar animal, usadas pelo Conselho Federal de Medicina Veterinária. Não avalia a saúde: em caso de dúvida, fale com o veterinário.</p></div>
  );
}
