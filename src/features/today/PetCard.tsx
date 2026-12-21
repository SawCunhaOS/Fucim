import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Portrait } from '@/features/pets/Portrait';
import { hhmm } from '@/shared/lib/dates';
import type { Task } from '@/shared/lib/care';
import type { Pet } from '@/shared/lib/types';
import { count, grams } from '@/shared/messages/ptBR';
import { Icon } from '@/shared/ui/Icon';

interface Props { pet: Pet; tasks: Task[]; now: string; tomorrow?: string; hasPlan: boolean; onToggle: (key: string) => void }

/** One pet's day. Tapping a meal marks it; tapping again removes the mark. */
export function PetCard({ pet, tasks, now, tomorrow, hasPlan, onToggle }: Props) {
  const missing = tasks.filter((t) => !t.done), late = missing.filter((t) => t.time <= now);
  const status = !tasks.length ? (tomorrow ? `Começa amanhã às ${tomorrow}` : 'Sem horários de comida')
    : !missing.length ? 'Tudo feito hoje' : late.length ? `${late.length === 1 ? 'Falta' : 'Faltam'} ${count(late.length, 'refeição', 'refeições')}` : `Próxima às ${missing[0].time}`;
  return (
    <section className="card pet" style={{ '--c': pet.color } as CSSProperties} aria-labelledby={`pet-${pet.id}`}>
      <div className="pet__head">
        <span className="thumb"><Portrait look={pet} sleeping={tasks.length > 0 && !missing.length} /></span>
        <div><h2 id={`pet-${pet.id}`}><Link to={`/bichos/${pet.id}`}>{pet.name}</Link></h2><p>{status}</p></div>
      </div>
      {tasks.map((t) => (
        <button key={t.key} className="task" type="button" aria-pressed={!!t.done} onClick={() => onToggle(t.key)}>
          <span className="task__icon"><Icon name="bowl" /></span>
          <span><b>{t.foodName || 'Comida'}</b><small>{grams(t.grams)}, {t.done ? `das ${t.time}, feito às ${hhmm(new Date(t.done.ts))}` : `às ${t.time}`}</small></span>
          <i><Icon name="check" /></i>
        </button>
      ))}
      {!hasPlan && <Link className="btn" to={`/bichos/${pet.id}/comida`}>Criar rotina de comida</Link>}
    </section>
  );
}
