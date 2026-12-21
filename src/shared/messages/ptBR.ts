import type { Coat, Pet, Sex, Species } from '@/shared/lib/types';

const by = (p: Pick<Pet, 'sex'>, f: string, m: string, n: string) => (p.sex === 'femea' ? f : p.sex === 'macho' ? m : n);
/** Agreement follows the recorded sex; without it, the text stays neutral. */
export const ofPet = (p: Pet) => `${by(p, 'da', 'do', 'de')} ${p.name}`;
export const species: Record<Species, string> = { gato: 'Gato', cachorro: 'Cachorro', coelho: 'Coelho', ave: 'Ave', outro: 'Outro' };
export const coats: Record<Coat, string> = { liso: 'Liso', tigrado: 'Tigrado', branco: 'Com branco no rosto' };
export const sexes: Record<Sex, string> = { '': 'Não informado', femea: 'Fêmea', macho: 'Macho' };
export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const grams = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg` : `${n.toLocaleString('pt-BR')} g`);
export const and = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);
