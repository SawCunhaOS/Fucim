import { F } from '@/app/parts';
import { change, useApp } from '@/app/store';
import { pet } from '@/shared/lib/care';
import { gen } from '@/shared/lib/text';
import type { Pet } from '@/shared/lib/types';
import { showCast } from '@/shared/lib/welfare';

/** Invites to talk with the vet about neutering. It never gives an age: that depends on species, size and breed. */
export function CastCard({ p }: { p: Pet }) {
  const { s } = useApp();
  if (!showCast(s, p)) return null;
  const set = (fn: (x: Pet) => void, msg: string) => change((d) => { fn(pet(d, p.id)!); return msg; });
  return (
    <section className="cd pd castc" id="s-cast" aria-labelledby="castT"><h2 id="castT">Já pensou em castrar {gen(p, 'a ', 'o ', '')}{p.name}?</h2>
      <p>Evita filhotes fora de hora. Também pode diminuir o xixi para marcar território e o risco de alguns tipos de câncer.</p>
      <p className="sm mut">A melhor idade muda com a espécie, o tamanho e a raça. Quem define é o veterinário.</p>
      <div className="acts"><F f="consulta" a={`p:${p.id}:cast`} className="btn p">Marcar conversa</F><button type="button" className="btn" data-cast="sim" onClick={() => set((x) => { x.cast = 'Sim'; }, 'Castração anotada')}>Já é {gen(p, 'castrada', 'castrado', 'castrado')}</button>
        <button type="button" className="lk" data-cast="nao" onClick={() => set((x) => { x.nc = '1'; }, 'Aviso dispensado')}>Não mostrar mais</button></div></section>
  );
}
