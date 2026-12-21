import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useStore } from '@/app/store';
import { savePlan, uid } from '@/shared/lib/care';
import { parseNumber, parseTimes } from '@/shared/lib/dates';
import type { AppState, Pet } from '@/shared/lib/types';
import { ofPet } from '@/shared/messages/ptBR';
import { TextField } from '@/shared/ui/fields';

const NEW = 'nova';
const show = (n: number) => String(n).replace('.', ',');

export function FoodPage() {
  const { id } = useParams();
  const { state } = useStore();
  const pet = state.pets.find((p) => p.id === id);
  return pet ? <FoodForm key={pet.id} pet={pet} state={state} /> : <Navigate to="/bichos" replace />;
}

function FoodForm({ pet, state }: { pet: Pet; state: AppState }) {
  const { update } = useStore();
  const navigate = useNavigate();
  const plan = state.plans.find((p) => p.pet === pet.id);
  const [food, setFood] = useState(state.foods.some((f) => f.id === plan?.food) ? plan!.food : state.foods[0]?.id ?? NEW);
  const stock = state.foods.find((f) => f.id === food);
  const [name, setName] = useState(''), [pack, setPack] = useState(''), [left, setLeft] = useState<string | null>(null);
  const [grams, setGrams] = useState(plan ? show(plan.grams) : ''), [times, setTimes] = useState(plan?.times.join(', ') ?? '07:30, 19:00');
  const [tried, setTried] = useState(false);

  const g = parseNumber(grams), kg = parseNumber(pack), hours = parseTimes(times);
  const has = left === null ? null : parseNumber(left);
  const errors = {
    name: food === NEW && !name.trim() ? 'Diga o nome da ração.' : undefined,
    pack: food === NEW && !(kg > 0) ? 'Informe o peso do pacote.' : undefined,
    left: food !== NEW && has !== null && !(has >= 0) ? 'Escreva o peso assim: 1,5.' : undefined,
    grams: !(g > 0) ? 'Informe a quantidade por refeição.' : undefined,
    times: !hours ? 'Escreva as horas assim: 8h e 20h.' : undefined,
  };

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault(); setTried(true);
    const bad = Object.entries(errors).find(([, v]) => v)?.[0];
    if (bad || !hours) { e.currentTarget.querySelector<HTMLElement>(`[name=${bad ?? 'times'}]`)?.focus(); return; }
    const id = food === NEW ? uid() : food;
    update((s) => savePlan({
      ...s,
      foods: food === NEW ? [...s.foods, { id, name: name.trim(), pack: kg * 1000, left: kg * 1000 }] : s.foods.map((f) => (f.id === id && has !== null ? { ...f, left: has * 1000, pack: Math.max(f.pack, has * 1000) } : f)),
    }, { pet: pet.id, food: id, grams: g, times: hours }, new Date()));
    void navigate('/');
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  return (
    <form className="narrow" onSubmit={submit} noValidate>
      <div className="head"><h1 tabIndex={-1}>Comida {ofPet(pet)}</h1><p>{plan ? 'Vale a partir de agora. O que já foi registrado não muda.' : 'Com os horários, Hoje mostra o que falta e avisa quando a ração está acabando.'}</p></div>
      <div className="field"><label htmlFor="food">Ração</label>
        <select id="food" value={food} onChange={(e) => { setFood(e.target.value); setLeft(null); }}>
          {state.foods.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}<option value={NEW}>Outra ração</option>
        </select>
      </div>
      {food === NEW ? <>
        <TextField label="Nome da ração" hint="como está no pacote" name="name" value={name} onChange={setName} error={err('name')} maxLength={80} />
        <TextField label="Tamanho do pacote (kg)" name="pack" inputMode="decimal" value={pack} onChange={setPack} error={err('pack')} />
      </> : <TextField label="Quanto tem agora (kg)" name="left" inputMode="decimal" value={left ?? show(Math.round((stock?.left ?? 0) / 10) / 100)} onChange={setLeft} error={err('left')} />}
      <TextField label="Quantidade por refeição (g)" name="grams" inputMode="decimal" value={grams} onChange={setGrams} error={err('grams')} />
      <TextField label="Horários" hint="ex.: 8h e 20h" name="times" value={times} onChange={setTimes} error={err('times')} />
      <div className="actions"><button className="btn btn--main" type="submit">Salvar</button><Link className="btn" to="/">Agora não</Link></div>
    </form>
  );
}
