import { useState, type CSSProperties, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useStore } from '@/app/store';
import { Portrait } from '@/features/pets/Portrait';
import { savePet, uid } from '@/shared/lib/care';
import { isoDay } from '@/shared/lib/dates';
import { CARD, COATS, FUR, SPECIES, type Pet, type Sex } from '@/shared/lib/types';
import { coats, sexes, species } from '@/shared/messages/ptBR';
import { Choice, TextField } from '@/shared/ui/fields';

/** New pet or edit: the route decides, and the key gives each pet its own form state. */
export function PetFormPage() {
  const { id } = useParams();
  const { state } = useStore();
  const pet = state.pets.find((p) => p.id === id);
  if (id && !pet) return <Navigate to="/bichos" replace />;
  const free = CARD.find((c) => !state.pets.some((p) => p.color === c)) ?? CARD[state.pets.length % CARD.length];
  return <PetForm key={id ?? 'novo'} pet={pet ?? { id: '', name: '', species: 'gato', sex: '', birth: '', allergies: '', fur: FUR[0], coat: 'liso', color: free }} />;
}

function PetForm({ pet }: { pet: Pet }) {
  const { update } = useStore();
  const navigate = useNavigate();
  const [p, setP] = useState(pet);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Pet>) => setP((x) => ({ ...x, ...patch }));
  const noName = !p.name.trim(), future = !!p.birth && p.birth > isoDay(new Date());

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault(); setTried(true);
    if (noName || future) { e.currentTarget.querySelector<HTMLElement>(noName ? '[name=name]' : '[name=birth]')?.focus(); return; }
    const saved = { ...p, id: p.id || uid(), name: p.name.trim(), allergies: p.allergies.trim() };
    update((s) => savePet(s, saved));
    void navigate(pet.id ? '/bichos' : `/bichos/${saved.id}/comida`);
  };

  return (
    <form className="sheet" onSubmit={submit} noValidate style={{ '--c': p.color } as CSSProperties}>
      <div className="stage"><p>{pet.id ? 'Editar cadastro' : 'Novo bicho'}</p><h1 tabIndex={-1}>{p.name || '\u00a0'}</h1><Portrait look={p} /></div>
      <div className="fields">
        <h2>Quem é</h2>
        <TextField label="Nome" name="name" value={p.name} onChange={(name) => set({ name })} error={tried && noName ? 'Diga o nome do bicho.' : undefined} maxLength={60} />
        <Choice legend="Espécie" name="species" className="faces" value={p.species} options={SPECIES} onChange={(v) => set({ species: v })}>
          {(v) => <><span><Portrait look={{ species: v, fur: p.fur, coat: 'liso' }} /></span>{species[v]}</>}
        </Choice>
        <Choice legend="Sexo" name="sex" className="chips" value={p.sex} options={Object.keys(sexes) as Sex[]} onChange={(sex) => set({ sex })}>{(v) => <span>{sexes[v]}</span>}</Choice>
        <TextField label="Nascimento" hint="pode ser aproximado" type="date" name="birth" value={p.birth} onChange={(birth) => set({ birth })} error={future ? 'Não pode ser no futuro.' : undefined} />
        <TextField label="Alergias" hint="opcional" name="allergies" value={p.allergies} onChange={(allergies) => set({ allergies })} maxLength={200} />
        <h2>Como ele é</h2>
        <Choice legend="Cor do pelo" name="fur" className="swatches" value={p.fur} options={FUR} onChange={(fur) => set({ fur })}>{(v) => <span role="img" aria-label={`Pelo ${FUR.indexOf(v) + 1}`} style={{ background: v }} />}</Choice>
        <Choice legend="Padrão" name="coat" className="chips" value={p.coat} options={COATS} onChange={(coat) => set({ coat })}>{(v) => <span>{coats[v]}</span>}</Choice>
        <Choice legend="Cor do cartão" name="color" className="swatches" value={p.color} options={CARD} onChange={(color) => set({ color })}>{(v) => <span role="img" aria-label={`Cartão ${CARD.indexOf(v) + 1}`} style={{ background: v }} />}</Choice>
        <div className="actions"><button className="btn btn--main" type="submit">Salvar</button>{pet.id && <Link className="btn" to={`/bichos/${pet.id}/comida`}>Rotina de comida</Link>}</div>
      </div>
    </form>
  );
}
