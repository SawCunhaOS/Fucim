import type { Pet } from './types';

export const uid = () => Math.random().toString(36).slice(2, 9);
export const by = <T extends { id: string }>(all: T[], id?: string) => all.find((x) => x.id === id);
export const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const nf = (n: number, digits = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits });
/** Birds and newborns lose the detail in kilos: 0,086 kg is shown as 86 g. */
export const weight = (kg: number) => (kg < 1 ? `${nf(kg * 1000, 0)} g` : `${nf(kg)} kg`);
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const has = (x: unknown): x is number => x !== '' && x != null;
export const and = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a.at(-1)}`);
export const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
export const low = (s: string) => s.replace(/^./, (c) => c.toLowerCase());
export const join = (a: (string | undefined | false | 0)[], sep = ', ') => a.filter(Boolean).join(sep);
/** Compares names regardless of case and accents. */
export const plain = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Agreement follows the sex on the record; without it, the neutral form. */
export const gen = (p: Pick<Pet, 'sex'> | undefined, f: string, m: string, n: string) => (p?.sex === 'Fêmea' ? f : p?.sex === 'Macho' ? m : n);
export const the = (p: Pet) => gen(p, 'a ', 'o ', '') + p.name;
export const of = (p?: Pet) => (p ? gen(p, 'da ', 'do ', 'de ') + p.name : 'de Removido');
export const kindOf = (p: Pet) => ({ gato: gen(p, 'Gata', 'Gato', 'Gato'), cachorro: gen(p, 'Cachorra', 'Cachorro', 'Cachorro'), coelho: gen(p, 'Coelha', 'Coelho', 'Coelho'), ave: 'Ave', outro: 'Bicho' })[p.sp];
