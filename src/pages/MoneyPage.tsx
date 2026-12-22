import type { CSSProperties, ReactNode } from 'react';
import { Add, Chips, Empty, Head, PeriodPicker, PetFilter, Sec, Tabs, Ul, pickPet, tone } from '@/app/parts';
import { CATEGORY_ICONS } from '@/app/labels';
import { CopyButton } from '@/app/CopyButton';
import { openForm, setUi, useApp } from '@/app/store';
import { CostTypes } from '@/features/money/CostTypes';
import { pet } from '@/shared/lib/care';
import { ago, at, fd, month, monthName } from '@/shared/lib/dates';
import { download } from '@/shared/lib/download';
import { isExample } from '@/shared/lib/example';
import { CATEGORIES, CATEGORY_KEYS, costReport, costSheet, costText, forecast, part, sharesOf, spend, total, unitPrice, whoPaid, type CostReport, type Expense, type Share } from '@/shared/lib/money';
import { MONEY_TABS } from '@/shared/lib/routes';
import { brl, cap, gen, nf, of, pl } from '@/shared/lib/text';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';

const Frame = ({ tab, children }: { tab: string; children: ReactNode }) => <div className="in"><Head title="Gastos" right={<Add f="compra">Compra</Add>} /><Tabs items={MONEY_TABS} current={tab} /><div className="pan">{children}</div></div>;

/** Cost of each pet: columns for up to four, lines for more. Another touch goes back to all. */
function ByPet({ r }: { r: CostReport }) {
  const { ui } = useApp(), rest = r.rest(), none = rest > 0.01, n = r.rows.length + Number(none), max = Math.max(1, rest, ...r.rows.map((x) => x.t)), flat = n > 4;
  const inner = (face: ReactNode, name: string, v: number) => {
    const pc = `${r.total ? Math.round((v / r.total) * 100) : 0}%`;
    return flat ? <><span className="pl">{face}</span><b>{name}</b><span className="num">{brl(v)}, {pc}</span><i style={{ width: `${(v / max) * 100}%` }} /></> : <><span className="pl">{face}<i style={{ height: (v / max) * 120 }} /></span><span><b>{name}</b></span><span className="num">{brl(v)}</span><span className="mut">{pc}</span></>;
  };
  return (
    <div className={`${flat ? 'gl' : 'gc'} ${ui.pet === 'all' ? '' : 'one'}`} style={{ '--n': n, paddingBottom: 8 } as CSSProperties} role="group" aria-label="Toque para ver só um">
      {r.rows.map(({ p, t }) => <button key={p.id} type="button" style={tone(p.col)} data-pet={p.id} aria-pressed={ui.pet === p.id} onClick={() => pickPet(ui.pet === p.id ? 'all' : p.id)}>{inner(<Face look={p} />, p.name, t)}</button>)}{none && <div style={tone('var(--edge)')}>{inner('', 'Sem bicho', rest)}</div>}</div>
  );
}
export function MoneyPage() {
  const { s, ui } = useApp(), r = costReport(s, ui.pet, ui.per), house = ui.pet === 'all' ? r : costReport(s, 'all', ui.per), p = pet(s, ui.pet), next = forecast(s, ui.pet);
  const all = sharesOf(s, ui.pet), months = Array.from({ length: 12 }, (_, i) => { const m = month(11 - i); return { m, v: total(all.filter((e) => e.date.startsWith(m))) }; }), max = Math.max(1, ...months.map((x) => x.v)), chosen = months.find((x) => x.m === ui.month);
  const long = (m: string) => monthName(m, { month: 'long', year: 'numeric' });
  return (
    <Frame tab="/gastos">
      <section className="cd pd" style={{ marginTop: 12 }}><div className="hh"><p className="mut">{p ? gen(p, 'Só a ', 'Só o ', 'Só ') + p.name : 'Todos os bichos'}</p><PeriodPicker /></div><p className="big num" id="gt">{brl(r.total)}</p><p className="mut sm" style={{ marginTop: 6 }}>{r.average > 0 && `Média de ${brl(r.average)} por mês. `}{isExample(s) && 'Preços de exemplo.'}</p>
        <div className="ms" role="group" aria-label="Gasto por mês">{months.map(({ m, v }) => <button key={m} type="button" data-set="mes" data-v={m} aria-pressed={ui.month === m} aria-label={`${long(m)}: ${brl(v)}`} onClick={() => setUi({ month: ui.month === m ? '' : m })}><span><i style={{ height: `${(v / max) * 100}%` }} /></span>{monthName(m, { month: 'short' }).slice(0, 3)}</button>)}</div>
        <p className="sm" style={{ marginTop: 10, minHeight: 20 }}>{chosen ? <b>{cap(long(chosen.m))}: {brl(chosen.v)}</b> : <span className="mut">Toque em um mês para ver o valor.</span>}</p></section>
      <div className="g2">
        {house.items.length > 0 && <Sec id="cada" title="Por bicho" right={p && <button type="button" className="lk" data-pet="all" onClick={() => pickPet('all')}>Ver todos</button>}><ByPet r={house} /></Sec>}
        <Sec id="tipos" title="Por tipo">{r.items.length ? <CostTypes items={r.items} /> : <Empty f="compra" action="Registrar gasto">Nenhum gasto neste período.</Empty>}</Sec>
        <Sec id="prev" title="Próximos 30 dias"><div className="hh" style={{ paddingBlock: 10 }}><p className="sm mut" style={{ flex: 1 }}>Previsão pelo último preço pago</p><b className="mid num">{brl(next.reduce((a, w) => a + (w.price ?? 0), 0))}</b></div>
          {next.length ? <Ul>{next.map((w, i) => <li key={i} className="hh" style={{ flexWrap: 'nowrap', paddingBlock: 10 }}><div><b>{w.name}</b><p className="sm mut">{w.when}</p></div><b className="num" style={{ whiteSpace: 'nowrap' }}>{w.price === undefined ? 'sem preço' : brl(w.price)}</b></li>)}</Ul> : <Empty>Nada previsto.</Empty>}</Sec>
      </div></Frame>
  );
}

function PriceItem({ list }: { list: Expense[] }) {
  const [e, before] = list, varies = e.name === 'Exames e procedimentos', lowest = list.reduce((a, b) => (unitPrice(b) < unitPrice(a) ? b : a)), change = before && unitPrice(before) ? Math.round((unitPrice(e) / unitPrice(before) - 1) * 100) : null;
  return (
    <li className="hh" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', paddingBlock: 12 }}>
      <div><b>{e.name}</b><p className="sm mut">{fd(e.date)}{e.store && `, ${e.store}`}</p>{before && !varies && <p className="sm">{unitPrice(lowest) < unitPrice(e) ? `Menor: ${brl(unitPrice(lowest))}${e.kg ? ' por kg' : ''}${lowest.store ? `, ${lowest.store}` : ''}` : 'É o menor preço até agora'}</p>}</div>
      <div style={{ textAlign: 'right', flex: 'none' }} className="sm"><b className="num" style={{ fontSize: 17 }}>{brl(e.price)}</b>{e.kg ? <p className="mut num">{brl(unitPrice(e))}/kg</p> : null}<p className="mut">{varies ? 'varia por exame' : change === null ? '1º registro' : change > 0 ? `subiu ${change}%` : change < 0 ? `caiu ${-change}%` : 'mesmo preço'}</p></div></li>
  );
}
export function PricesPage() {
  const { s, ui } = useApp(), p = pet(s, ui.pet), groups = CATEGORY_KEYS.filter((k) => ui.cat === 'tudo' || ui.cat === k).map((k) => {
    const items = new Map<string, Expense[]>();
    spend(s).filter((e) => e.cat === k && part(s, e, ui.pet)).forEach((e) => items.set(e.name, [...(items.get(e.name) ?? []), e]));
    return { k, items };
  }).filter((g) => g.items.size);
  return (
    <Frame tab="/gastos/precos"><p className="mut sm" style={{ margin: '12px 4px' }}>O último valor de cada item e o quanto mudou desde a vez anterior.{isExample(s) && ' Preços de exemplo.'}</p>
      <div className="flt"><PetFilter /><Chips attr="cat" value={ui.cat} onPick={(cat) => setUi({ cat })} items={[['tudo', 'Todos'], ...Object.entries(CATEGORIES)]} /></div>
      <div className="g2">{groups.length ? groups.map(({ k, items }) => <Sec key={k} id={`p-${k}`} title={CATEGORIES[k]}><Ul>{[...items].map(([name, list]) => <PriceItem key={name} list={list} />)}</Ul></Sec>) : <section className="z"><div className="cd"><Empty>Nenhum preço{p && ` ${of(p)}`} com este filtro.</Empty><button type="button" className="lk" data-clear onClick={() => setUi({ pet: 'all', cat: 'tudo' })}>Ver todos</button></div></section>}</div></Frame>
  );
}

function Table({ r }: { r: CostReport }) {
  const { rows, cats } = r, none = r.rest() > 0.01, wide = rows.length > 4;
  const cells = (k?: (typeof cats)[number]) => r.all && <>{rows.map(({ p }) => { const v = r.value(p.id, k); return <td key={p.id} role="cell" className="v num" data-l={p.name} data-z={v < 0.005 ? '' : undefined}>{brl(v)}</td>; })}{none && <td role="cell" className="v num" data-l="Sem bicho" data-z={r.rest(k) < 0.005 ? '' : undefined}>{brl(r.rest(k))}</td>}</>;
  return (
    <div className="tt" {...(wide && { tabIndex: 0, role: 'region', 'aria-label': 'Tabela por tipo e por bicho' })}><table role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader">Tipo</th>{r.all && <>{rows.map(({ p }) => <th key={p.id} role="columnheader" className="v">{p.name}</th>)}{none && <th role="columnheader" className="v">Sem bicho</th>}</>}<th role="columnheader" className="v">Total</th></tr></thead>
      <tbody role="rowgroup">{cats.map((k) => <tr key={k} role="row"><th role="rowheader">{CATEGORIES[k]}</th>{cells(k)}<td role="cell" className="v num" data-l="Total"><b>{brl(total(r.items.filter((e) => e.cat === k)))}</b></td></tr>)}</tbody>
      <tfoot role="rowgroup"><tr role="row"><th role="rowheader">Tudo</th>{cells()}<td role="cell" className="v num" data-l="Total">{brl(r.total)}</td></tr></tfoot></table></div>
  );
}
function Entry({ e, all }: { e: Share; all: boolean }) {
  const { s } = useApp(), d = at(e.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), who = whoPaid(s, e), col = pet(s, e.pet)?.col;
  return <button type="button" className="it" data-f={e.form[0]} data-a={e.form[1]} data-n={e.name} onClick={() => openForm(...e.form)}><span className="dot pc" style={col ? tone(col) : undefined}><Icon name={CATEGORY_ICONS[e.cat]} /></span><span className="m"><b>{e.name}{e.kg ? `, ${nf(e.kg)} kg` : ''}</b><small>{d}, {who}{e.store && `, ${e.store}`}</small></span><span className="x">{d}, {who}</span><span className="x">{e.store}</span><span className="e num">{brl(e.v)}{!all && e.v < e.price - 0.005 && <><br /><span className="mut sm">de {brl(e.price)}</span></>}</span><Icon name="next" /></button>;
}
export function CostReportPage() {
  const { s, ui } = useApp(), r = costReport(s, ui.pet, ui.per), p = pet(s, ui.pet), months = [...new Set(r.items.map((e) => e.date.slice(0, 7)))];
  const sheet = () => costSheet(s, ui.pet, ui.per);
  const file = () => download(`fucim-gastos-${ago(0)}.csv`, `\ufeff${sheet().map((row) => row.map((x) => `"${x.replace(/"/g, '""')}"`).join(';')).join('\r\n')}`, 'text/csv');
  return (
    <Frame tab="/gastos/relatorio"><div className="flt" style={{ marginTop: 8 }}><PetFilter /></div>
      <section className="cd pd" style={{ marginTop: 8 }}><div className="hh"><p className="mut">{p?.name ?? 'Todos os bichos'}, de {fd(r.from)} a {fd(ago(0))}</p><PeriodPicker /></div><p className="big num" id="rt">{brl(r.total)}</p>{r.average > 0 && <p className="mut sm" style={{ marginTop: 6 }}>Média de {brl(r.average)} por mês</p>}
        <div className="acts"><button type="button" className="btn" data-down="csv" onClick={file}>Baixar planilha</button><CopyButton id="gasto" label="Copiar texto" text={() => costText(s, ui.pet, ui.per)} /><CopyButton id="csv" label="Copiar para planilha" text={() => sheet().map((x) => x.join('\t')).join('\n')} /><button type="button" className="btn" data-print onClick={() => { document.querySelectorAll<HTMLDetailsElement>('#gl details').forEach((d) => { d.open = true; }); print(); }}>Imprimir ou PDF</button></div></section>
      {!r.items.length ? <section className="z"><div className="cd"><Empty f="compra" action="Registrar gasto">Nenhum gasto neste período.</Empty></div></section> : <>
        <Sec id="tipo" title="Por tipo e por bicho"><Table r={r} /></Sec>
        <Sec id="tudo" title="Todos os lançamentos" right={<span className="mut sm">{pl(r.items.length, 'lançamento', 'lançamentos')}</span>}><div id="gl">{months.map((m, i) => { const items = r.items.filter((e) => e.date.startsWith(m)); return <details key={m} data-m={m} open={i === 0}><summary><h3>{cap(monthName(m, { month: 'long', year: 'numeric' }))}</h3><b className="num">{brl(total(items))}</b><Icon name="down" /></summary>{items.map((e, n) => <Entry key={e.id + n} e={e} all={r.all} />)}</details>; })}</div></Sec></>}
      <p className="mut sm" style={{ margin: '20px 4px 0' }}>Compras da casa são divididas assim: ração pela quantidade que cada um come, areia entre quem usa as caixas e o resto por igual. A divisão fica gravada na data da compra e não muda depois.</p></Frame>
  );
}
