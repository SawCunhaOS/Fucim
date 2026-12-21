import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useStore } from '@/app/store';
import { Portrait } from '@/features/pets/Portrait';
import { species } from '@/shared/messages/ptBR';
import { Icon } from '@/shared/ui/Icon';

export function PetsPage() {
  const { state } = useStore();
  return (
    <>
      <div className="head"><h1 tabIndex={-1}>Bichos</h1></div>
      <div className="tiles">
        {state.pets.map((p) => (
          <Link key={p.id} className="tile" to={`/bichos/${p.id}`} style={{ '--c': p.color } as CSSProperties}><b>{p.name}</b><small>{species[p.species]}</small><Portrait look={p} /></Link>
        ))}
        <Link className="tile tile--new" to="/bichos/novo"><Icon name="plus" />Novo bicho</Link>
      </div>
    </>
  );
}
