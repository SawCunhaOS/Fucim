import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { CARD, FUR } from '@/shared/lib/types';
import { Portrait } from './Portrait';

const SAMPLE = [
  { species: 'gato', fur: FUR[0], coat: 'tigrado', color: CARD[0] },
  { species: 'cachorro', fur: FUR[1], coat: 'liso', color: CARD[2] },
  { species: 'coelho', fur: FUR[4], coat: 'liso', color: CARD[1] },
] as const;

/** First visit: nothing recorded yet. */
export const Welcome = () => (
  <>
    <div className="head"><h1 tabIndex={-1}>Quem mora com você?</h1><p>Fucim é o diário dos seus bichos. Comece pelo primeiro: só o nome é obrigatório.</p></div>
    <div className="trio" aria-hidden="true">{SAMPLE.map((l) => <span key={l.species} className="tile" style={{ '--c': l.color } as CSSProperties}><Portrait look={l} /></span>)}</div>
    <Link className="btn btn--main" to="/bichos/novo">Cadastrar bicho</Link>
  </>
);
