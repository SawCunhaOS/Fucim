import { active, live } from '@/shared/lib/care';
import { ago, localStamp } from '@/shared/lib/dates';
import type { State } from '@/shared/lib/types';
import { field, type Problem } from './types';

export const SYMPTOMS = ['Vômito', 'Diarreia', 'Sem apetite', 'Bebendo muito', 'Xixi diferente', 'Cocô diferente', 'Coceira', 'Tosse', 'Mancando', 'Mais quieto'];
export const CARES = ['Passeio', 'Banho', 'Escovação', 'Cortar unhas', 'Brincadeira'];
/** Only names of common care for each species. How much and when is up to the person and the vet. */
export const SUGGESTED = {
  gato: ['Escovação', 'Cortar unhas', 'Escovar os dentes', 'Trocar a água', 'Brincadeira', 'Limpar as orelhas'],
  cachorro: ['Passeio', 'Banho', 'Escovação', 'Cortar unhas', 'Escovar os dentes', 'Limpar as orelhas', 'Trocar a água'],
  coelho: ['Repor o feno', 'Limpar a casinha', 'Escovação', 'Cortar unhas', 'Trocar a água', 'Tempo solto'],
  ave: ['Limpar a gaiola', 'Trocar a água', 'Banho', 'Tempo fora da gaiola', 'Lavar os potes'], outro: ['Trocar a água', 'Limpar o lugar dele', 'Brincadeira'],
};
export const FROM_NOW = 'Vale a partir de agora. O que já foi registrado não muda.';
export const NO_FUTURE = 'A data não pode ser no futuro.';

/** The pet given, the one on screen, or the only one at home. Empty: the form asks. */
export const pick = (s: State, a: string | undefined, here: string) => (live(s, a) ? a! : here || (active(s).length === 1 ? active(s)[0].id : ''));
export const petOptions = (s: State, keep?: string) => s.pets.filter((p) => !p.arq || p.id === keep).map((p): [string, string] => [p.id, p.name]);
export const whoField = (s: State, label: string, here: string, current?: string, a?: string) => { const v = current || pick(s, a, here); return field('pet', label, 'who', v, petOptions(s, v)); };
export const whenFields = (ts?: number, note?: string, hint = '') => [ts ? field('quando', 'Data e hora', 'datetime-local', localStamp(ts)) : field('quando', 'Data e hora', 'datetime-local?', '', undefined, 'em branco, usa agora'), field('note', 'Observação', 'text?', note, undefined, hint)];
export interface When { quando: string; note: string }
export const whenOf = (v: When) => (v.quando ? new Date(v.quando).getTime() : Date.now());
export const notFuture = (v: When): Problem => !!v.quando && new Date(v.quando).getTime() > Date.now() + 6e4 && ['quando', 'Não pode ser no futuro.'];
export const later = (d: string) => d > ago(0);
/** The part after "x:" in an argument. */
export const after = (a: string, prefix: string) => (a.startsWith(prefix) ? a.slice(prefix.length) : undefined);
export const unique = (a: (string | undefined)[]) => [...new Set(a.filter((x): x is string => !!x))];
