import { Add, Avatar, Empty, F, Head, Ring, Sec, Ul } from '@/app/parts';
import { change, openForm, useApp } from '@/app/store';
import { active, cleanBox, foodDays, lastBox, live, nameOf, perDay, pet } from '@/shared/lib/care';
import { daysSince, list, since } from '@/shared/lib/dates';
import { lastPrice, spend } from '@/shared/lib/money';
import { and, brl, by, nf, pl } from '@/shared/lib/text';
import type { Box, Food, Pet, Plan } from '@/shared/lib/types';
import { Icon } from '@/shared/ui/Icon';

const LATE = 'var(--late)';
const Eater = ({ p, x }: { p: Pet; x?: Plan }) => <li><button type="button" className="it" data-f="plano" data-a={p.id} onClick={() => openForm('plano', p.id)}><Avatar p={p} /><span className="m"><b>{p.name}</b><small>{x ? `${nf(x.g)} g às ${and(list(x.times))}` : 'Sem horários de refeição'}{p.al && <><br />Alergia: {p.al.toLowerCase()}</>}</small></span><Icon name="next" /></button></li>;

function FoodCard({ f }: { f: Food }) {
  const { s } = useApp(), use = perDay(s, f), d = foodDays(s, f), last = spend(s).find((e) => e.food === f.id), eaters = s.plan.filter((x) => x.food === f.id && live(s, x.pet)), low = d !== null && d <= 7, perKg = last?.kg ? last.price / last.kg : 0;
  return (
    <article className="cd pd"><div className="hh"><h3>{f.name}</h3><F f="racao" a={f.id}>Editar</F></div>
      <div className="gz"><Ring v={(f.left / f.pkg) * 100} big={d === null ? nf(f.left / 1000) : d} small={d === null ? 'kg' : d === 1 ? 'dia' : 'dias'} color={low ? LATE : undefined} />
        <div><p><b>{d === null ? 'Ninguém come esta' : d <= 0 ? 'Acaba hoje' : low ? `Acaba em ${pl(d, 'dia', 'dias')}` : 'Estoque bom'}</b></p><p className="sm mut">{nf(f.left / 1000)} kg de {nf(f.pkg / 1000)} kg{use > 0 && `, ${nf(use)} g por dia`}</p>
          {last && <p className="sm mut">{brl(last.price)}{perKg > 0 && `, ${brl(perKg)} por kg`}{perKg > 0 && use > 0 && `, cerca de ${brl((perKg * use * 30) / 1000)} por mês`}</p>}</div></div>
      {eaters.length > 0 && <Ul>{eaters.map((x) => <Eater key={x.pet} p={pet(s, x.pet)!} x={x} />)}</Ul>}<F f="compra" a={f.id} className="btn">Comprei</F></article>
  );
}
function SandCard() {
  const { s } = useApp(), x = s.sand, times = x.use ? Math.floor(x.left / x.use) : 0, last = lastPrice(s, 'areia', 'Areia');
  return (
    <article className="cd pd"><div className="hh"><h3>Areia</h3><F f="sacoareia">Ajustar</F></div>
      {x.off ? <Empty>Diga quanto tem para o app avisar quando estiver acabando.</Empty> : <div className="gz"><Ring v={(x.left / x.pkg) * 100} big={nf(x.left)} small="kg" color={times < 1 ? LATE : undefined} /><div><p><b>{times < 1 ? 'Não dá para uma troca' : `Dá para ${pl(times, 'troca', 'trocas')}`}</b></p><p className="sm mut">{nf(x.use)} kg em cada troca</p>{last && <p className="sm mut">{brl(last.price)}{last.kg ? `, ${brl(last.price / last.kg)} por kg` : ''}</p>}</div></div>}
      <div className="acts"><F f="compra" a="areia" className="btn">Comprei</F></div></article>
  );
}
function BoxCard({ b }: { b: Box }) {
  const { s } = useApp(), t = lastBox(s, b.id, 'troca'), left = t ? b.every - daysSince(t) : 0, n = Math.max(0, left), users = b.pets.filter((id) => live(s, id)).map((id) => nameOf(s, id));
  const act = (op: string) => change((d) => cleanBox(d, b.id, op, Date.now()));
  return (
    <article className="cd pd"><div className="hh"><h3>{b.name}</h3><F f="caixa" a={b.id}>Editar</F></div>
      <div className="gz"><Ring v={(n / b.every) * 100} big={n} small={n === 1 ? 'dia' : 'dias'} color={left <= 2 ? LATE : undefined} /><div><p><b>Limpa {since(lastBox(s, b.id, 'limpeza'))}</b></p><p className={`sm ${left < 0 ? 'lt' : 'mut'}`}>{!t ? 'Nenhuma troca completa registrada' : left < 0 ? `Troca completa atrasada ${pl(-left, 'dia', 'dias')}` : left === 0 ? 'Troca completa hoje' : `Troca completa em ${pl(left, 'dia', 'dias')}`}</p><p className="sm mut">Usada por {and(users) || 'ninguém'}</p></div></div>
      <div className="acts"><button type="button" className="btn p" data-lit="limpeza" data-a={b.id} onClick={() => act('limpeza')}>Limpei</button><button type="button" className="btn" data-lit="troca" data-a={b.id} onClick={() => act('troca')}>Troquei tudo</button></div></article>
  );
}
export function HousePage() {
  const { s } = useApp(), hungry = active(s).filter((p) => !s.plan.some((x) => x.pet === p.id && by(s.foods, x.food)));
  return (
    <div className="in"><Head title="Casa">Comida e areia</Head>
      <Sec id="racoes" title="O que tem em casa" right={<Add f="racao">Ração</Add>} raw><div className="cdg">{s.foods.length ? s.foods.map((f) => <FoodCard key={f.id} f={f} />) : <div className="cd"><Empty f="racao" action="Cadastrar ração">Nenhuma ração cadastrada.</Empty></div>}{(s.boxes.length > 0 || !s.sand.off) && <SandCard />}</div></Sec>
      {hungry.length > 0 && <Sec id="sem" title="Sem horários de comida"><Ul>{hungry.map((p) => <Eater key={p.id} p={p} />)}</Ul></Sec>}
      <Sec id="caixas" title="Caixas de areia" right={<Add f="caixa">Caixa</Add>} raw><div className="cdg">{s.boxes.length ? s.boxes.map((b) => <BoxCard key={b.id} b={b} />) : <div className="cd"><Empty>Nenhuma caixa cadastrada.</Empty></div>}</div></Sec></div>
  );
}
