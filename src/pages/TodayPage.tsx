import { Link } from 'react-router';
import { useNow, useStore } from '@/app/store';
import { Welcome } from '@/features/pets/Welcome';
import { PetCard } from '@/features/today/PetCard';
import { daysLeft, firstTomorrow, tasksOn, toggleMeal } from '@/shared/lib/care';
import { hhmm, isoDay, longDay } from '@/shared/lib/dates';
import { and, count, grams } from '@/shared/messages/ptBR';

/** Daily use: who still has to eat, one card per pet, and the food that is running out. */
export function TodayPage() {
  const { state, update } = useStore();
  const now = useNow(), clock = hhmm(now), tasks = tasksOn(state, isoDay(now));
  if (!state.pets.length) return <Welcome />;
  const late = state.pets.filter((p) => tasks.some((t) => t.pet === p.id && !t.done && t.time <= clock));
  const low = state.foods.map((f) => ({ f, days: daysLeft(state, f.id) })).filter((x) => x.days !== null && x.days <= 7);
  const title = late.length ? `${late.length === 1 ? 'Falta' : 'Faltam'} ${and(late.map((p) => p.name))}` : !tasks.length ? 'Nada marcado hoje' : 'Tudo em dia';
  return (
    <>
      <div className="head"><p>{longDay(now)}</p><h1 tabIndex={-1}>{title}</h1></div>
      <div className="grid">
        {state.pets.map((p) => (
          <PetCard key={p.id} pet={p} tasks={tasks.filter((t) => t.pet === p.id)} now={clock} tomorrow={firstTomorrow(state, p.id, now)?.time}
            hasPlan={state.plans.some((x) => x.pet === p.id)} onToggle={(key) => update((s) => toggleMeal(s, key, new Date()))} />
        ))}
      </div>
      {low.length > 0 && (
        <section className="card plain"><h2>Ração acabando</h2>
          {low.map(({ f, days }) => <p key={f.id}><Link to={`/bichos/${state.plans.find((p) => p.food === f.id)!.pet}/comida`}>{f.name}</Link>: {grams(f.left)}, {days === 0 ? 'não dá para um dia' : `dá para ${count(days!, 'dia', 'dias')}`}</p>)}
        </section>
      )}
    </>
  );
}
