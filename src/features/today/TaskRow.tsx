import { F } from '@/app/parts';
import { iconOf, taskSub, taskText, whoIs } from '@/app/labels';
import { toggleTasks, useApp } from '@/app/store';
import { nameOf, type TodayTask } from '@/shared/lib/care';
import { and } from '@/shared/lib/text';
import { Icon } from '@/shared/ui/Icon';

/** One touch marks, another unmarks. Once done, the pencil corrects the hour, the amount or the pet. */
export function TaskRow({ t, who = false, flat = false, onMark }: { t: TodayTask; /** names the pet */ who?: boolean; /** grey background, inside a white block */ flat?: boolean; onMark?: () => void }) {
  const { s, fresh } = useApp(), title = taskText(s, t)[0], done = !!t.log;
  const row = (
    <button type="button" className={`k${done && fresh.has(t.key) ? ' fr' : ''}`} style={flat ? { background: 'var(--bg)' } : undefined} {...{ [onMark ? 'data-yt' : 'data-task']: t.key }} aria-pressed={done} onClick={onMark ?? (() => toggleTasks([t.key]))}>
      <span className="ki"><Icon name={iconOf(t)} /></span><span><b>{title}{who && whoIs(s, t)}</b><small>{taskSub(s, t)}</small></span><i><Icon name="check" /></i>
    </button>
  );
  if (!t.log) return row;
  return <div className="kw">{row}<F f="marca" a={t.log.id} className="ico ked" label={`Corrigir: ${title}${t.pet ? `, ${nameOf(s, t.pet)}` : ''}`}><Icon name="edit" /></F></div>;
}

/** Boxes cleaned at the same time become a single line. */
export function BoxRows({ list }: { list: TodayTask[] }) {
  const { s } = useApp(), groups = new Map<string, TodayTask[]>();
  list.forEach((t) => { const k = t.log ? t.key : (t.prev ? 'p' : '') + t.time; groups.set(k, [...(groups.get(k) ?? []), t]); });
  return <>{[...groups].map(([k, g]) => (g.length < 2 ? <TaskRow key={k} t={g[0]} /> : (
    <button key={k} type="button" className="k" data-tasks={g.map((t) => t.key).join(',')} aria-pressed="false" onClick={() => toggleTasks(g.map((t) => t.key))}>
      <span className="ki"><Icon name="litter" /></span><span><b>Limpar as {g.length} caixas</b><small>{taskText(s, g[0])[2]}, {and(g.map((t) => t.a.replace(/^caixa d[oae]s? /i, '')))}</small></span><i><Icon name="check" /></i>
    </button>
  )))}</>;
}
