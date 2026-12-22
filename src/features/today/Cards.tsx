import { useInstall } from '@/features/settings/install';
import { dueText } from '@/app/labels';
import { A, F, Fold, tone } from '@/app/parts';
import { openForm, change, toggleFold, useApp } from '@/app/store';
import { pregnancy } from '@/shared/lib/breeding';
import { calm, cleanBox, foodDays, lastBox, live, overdue, pending, soon, tomorrow, urgent, visitsToday, type TodayTask } from '@/shared/lib/care';
import { daysSince, hhmm } from '@/shared/lib/dates';
import { PLAY, WATER, hasPlay, hasWater } from '@/shared/lib/welfare';
import { join, of, pl, the } from '@/shared/lib/text';
import type { Pet, State } from '@/shared/lib/types';
import { petUrl } from '@/shared/lib/routes';
import { Face } from '@/shared/ui/Face';
import { Icon } from '@/shared/ui/Icon';
import { HealthLines } from './HealthLines';
import { BoxRows, TaskRow } from './TaskRow';

/** What the card shows, and what is already done and folded. */
function parts(all: TodayTask[], fresh: ReadonlySet<string>, open: boolean) {
  return { shown: all.filter((t) => pending(t) || (t.log && (fresh.has(t.key) || open))), done: all.filter((t) => t.log && !fresh.has(t.key)) };
}
function lastDone(all: TodayTask[]) {
  const done = all.filter((t) => t.log).sort((a, b) => b.log!.ts - a.log!.ts), t = done.find((x) => x.type === 'refeicao') ?? done[0];
  return t ? `${{ refeicao: 'Comeu', remedio: 'Remédio', areia: 'Areia limpa', cuidado: t.name }[t.type]} às ${hhmm(new Date(t.log!.ts))}` : '';
}
export const cardOpen = (s: State, id: string, all: TodayTask[], fresh: ReadonlySet<string>, fold: Record<string, boolean>) => parts(all.filter((t) => t.pet === id), fresh, fold[`b-${id}`]).shown.length > 0 || urgent(s, id).length > 0;

const Toggle = ({ k, n, label }: { k: string; n: number; label: string }) => {
  const on = !!useApp().ui.fold[k];
  return n ? <button type="button" className="ico" data-fold={k} aria-expanded={on} aria-label={`${on ? 'Esconder' : 'Ver'} ${label}`} onClick={() => toggleFold(k)}><Icon name="down" /></button> : null;
};

/** A pet in Today: open while something is missing, small and asleep when all is done. */
export function PetCard({ p, all, solo = false }: { p: Pet; all: TodayTask[]; solo?: boolean }) {
  const { s, ui, fresh } = useApp(), mine = all.filter((t) => t.pet === p.id), k = `b-${p.id}`, { shown, done } = parts(mine, fresh, ui.fold[k]);
  const open = shown.length > 0 || urgent(s, p.id).length > 0 || !!pregnancy(s, p.id), n = mine.filter(pending).length, next = mine.find((t) => !t.log), date = soon(s, p.id), start = mine.length ? undefined : tomorrow(s, p.id);
  const line = start ? `Começa amanhã às ${start.time}` : !open ? (mine.length ? join([lastDone(mine) || (next && `Próximo às ${next.time}`), solo && date && dueText(date)], '. ') : 'Sem horários')
    : n ? `${n === 1 ? 'Falta' : 'Faltam'} ${pl(n, 'cuidado', 'cuidados')}` : overdue(s, p.id).length ? 'Cuidados em dia, data vencida' : visitsToday(s, p.id).length ? 'Tem consulta hoje' : mine.length ? 'Tudo feito por agora' : 'Sem horários de comida';
  return (
    <section className={`b pc ${open ? '' : 's'} ${solo ? 'solo' : ''}`} data-band={p.id} style={{ ...tone(p.col), viewTransitionName: k }} aria-labelledby={`n-${p.id}`}>
      <div className="bh"><A className="pt" to={petUrl(p.id)} hidden style={{ viewTransitionName: `p-${p.id}` }}><Face look={p} sleeping={calm(s, p.id, all)} /></A>
        <div className="bt"><h2 id={`n-${p.id}`}><A to={petUrl(p.id)}>{p.name}</A></h2><p>{line}</p></div><Toggle k={k} n={done.length} label={`${pl(done.length, 'cuidado feito', 'cuidados feitos')} ${of(p)}`} /></div>
      <div className="ks">{shown.map((t) => <TaskRow key={t.key} t={t} />)}</div>
      {open && <HealthLines id={p.id} />}
      {!mine.length && !start && <div className="ks"><F f="plano" a={p.id}>Criar rotina</F></div>}
    </section>
  );
}

const fullChange = (box: string) => change((d) => cleanBox(d, box, 'troca', Date.now()));
/** What the house itself needs: boxes, food and litter running out. */
export function HouseCard({ all }: { all: TodayTask[] }) {
  const { s, ui, fresh } = useApp(), mine = all.filter((t) => t.type === 'areia'), { shown, done } = parts(mine, fresh, ui.fold['b-casa']);
  const alerts: { text: string; action: React.ReactNode }[] = [], buy = (id: string) => <F f="compra" a={id}>Comprei</F>;
  s.boxes.filter((b) => !b.pets.length || b.pets.some((id) => live(s, id))).forEach((b) => {
    const t = lastBox(s, b.id, 'troca'), left = t ? b.every - daysSince(t) : 1;
    if (left <= 0) alerts.push({ text: `${b.name}: troca completa ${left ? `atrasada ${pl(-left, 'dia', 'dias')}` : 'é hoje'}`, action: <button type="button" className="lk" data-lit="troca" data-a={b.id} onClick={() => fullChange(b.id)}>Troquei tudo</button> });
  });
  s.foods.forEach((f) => { const d = foodDays(s, f); if (d !== null && d <= 7) alerts.push({ text: d > 0 ? `${f.name} acaba em ${pl(d, 'dia', 'dias')}` : `${f.name} acaba hoje`, action: buy(f.id) }); });
  const lastMeal = Math.max(0, ...s.log.filter((l) => l.type === 'refeicao').map((l) => l.ts)), off = lastMeal ? daysSince(lastMeal) : 0;
  if (off >= 3 && s.foods.length && s.plan.length) alerts.push({ text: `Faz ${off} dias sem marcar refeição. Confira quanto tem de ração`, action: <A className="lk" to="/casa">Conferir</A> });
  if (s.boxes.length && !s.sand.off && s.sand.left < s.sand.use) alerts.push({ text: 'A areia em estoque não dá para uma troca', action: buy('areia') });
  if (!mine.length && !alerts.length) return null;
  const n = mine.filter(pending).length;
  return (
    <section className={`b casa ${shown.length || alerts.length ? '' : 's solo'}`} data-band="casa" style={{ viewTransitionName: 'b-casa' }} aria-labelledby="n-casa">
      <div className="bh"><span className="pt"><Icon name="home" /></span><div className="bt"><h2 id="n-casa"><A to="/casa">Casa</A></h2><p>{n ? `Falta limpar ${pl(n, 'caixa', 'caixas')}` : lastDone(mine) || 'Tudo em dia'}</p></div><Toggle k="b-casa" n={done.length} label={pl(done.length, 'limpeza feita', 'limpezas feitas')} /></div>
      <div className="ks"><BoxRows list={shown} /></div>
      {alerts.map((a) => <div key={a.text} className="w"><p>{a.text}</p>{a.action}</div>)}
    </section>
  );
}

/** Only for who started from zero: what is missing for the app to really help. */
export function ToDo() {
  const { s, ui } = useApp(), { installed } = useInstall();
  if (!s.setup) return null;
  const living = s.pets.filter((p) => !p.arq), off = s.setup.dis, items: { k: string; icon: 'bowl' | 'litter' | 'vac' | 'clock' | 'down2' | 'drop' | 'spark'; text: string; f: [string, string] }[] = [];
  living.filter((p) => !s.plan.some((x) => x.pet === p.id)).forEach((p) => items.push({ k: `c${p.id}`, icon: 'bowl', text: `Horários de comida ${of(p)}`, f: ['plano', p.id] }));
  if (living.some((p) => p.sp === 'gato') && !s.boxes.length) items.push({ k: 'b', icon: 'litter', text: 'Caixa de areia', f: ['caixa', ''] });
  living.filter((p) => !s.vax.some((v) => v.pet === p.id)).forEach((p) => items.push({ k: `v${p.id}`, icon: 'vac', text: `Vacinas ${of(p)}, da carteirinha`, f: ['vacina', `p:${p.id}`] }));
  const thirsty = living.find((p) => !hasWater(s, p.id) && !off.includes(`a${p.id}`)), bored = living.find((p) => !hasPlay(s, p.id) && !off.includes(`g${p.id}`));
  if (thirsty) items.push({ k: `a${thirsty.id}`, icon: 'drop', text: `Lembrar da água ${of(thirsty)}`, f: ['rotina', `p:${thirsty.id}:${WATER}`] });
  if (bored) items.push({ k: `g${bored.id}`, icon: 'spark', text: `Hora de brincar com ${the(bored)}`, f: ['rotina', `p:${bored.id}:${PLAY}`] });
  if (!s.rem.ok) items.push({ k: 'r', icon: 'clock', text: 'Escolher os avisos', f: ['ajustes', ''] });
  if (!installed) items.push({ k: 'i', icon: 'down2', text: 'Instalar o Fucim no aparelho', f: ['instalar', ''] });
  const all = items.filter((x) => !off.includes(x.k)), left = ui.fold.todo || all.length < 6 ? all : all.slice(0, 4);
  if (!left.length) return null;
  return (
    <section className="cd todo" style={{ marginBottom: 12 }}><h2 style={{ padding: '12px 0 2px' }}>Para completar</h2><ul className="list">{left.map((x) => (
      <li key={x.k} className="rw"><button type="button" className="it" data-f={x.f[0]} data-a={x.f[1]} onClick={() => openForm(...x.f)}><span className="dot"><Icon name={x.icon} /></span><span className="m"><b>{x.text}</b></span></button>
        <button type="button" className="ico" data-dis={x.k} aria-label={`Dispensar: ${x.text}`} onClick={() => change((d) => { d.setup?.dis.push(x.k); return 'Dispensado'; })}><Icon name="x" /></button></li>
    ))}</ul>{all.length > 5 && <p style={{ paddingBlock: 6 }}><Fold k="todo" more={`Mais ${all.length - 4}`} less="Mostrar menos" /></p>}</section>
  );
}
