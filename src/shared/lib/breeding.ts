import { addDays, dm, fd, rel } from './dates';
import { pet } from './care';
import { join, pl, plain } from './text';
import type { Mating, Pet, Species, State } from './types';

/** Days of pregnancy counted from the mating (Merck Veterinary Manual). Other species have no range here, on purpose. */
const PREGNANCY: Partial<Record<Species, [number, number]>> = { cachorro: [58, 72], gato: [64, 66], coelho: [31, 31] };

/** First and last likely day of birth. The date given by the vet always wins. */
export function birthWindow(s: State, c: Mating): [string, string] | null {
  if (c.prev) return [c.prev, c.prev];
  const sp = pet(s, c.pet)?.sp, g = sp && PREGNANCY[sp];
  return g ? [addDays(c.date, g[0]), addDays(c.date2 || c.date, g[1])] : null;
}
export const windowText = (s: State, c: Mating) => { const w = birthWindow(s, c); return !w ? '' : w[0] === w[1] ? `por volta de ${dm(w[0])}` : `entre ${dm(w[0])} e ${dm(w[1])}`; };
export const matingsOf = (s: State, id: string) => s.cruz.filter((c) => c.pet === id || c.macho === id).sort((a, b) => b.date.localeCompare(a.date));
export const openMating = (s: State, id: string) => s.cruz.find((c) => c.pet === id && !c.parto && c.st !== 'nao');
export const pregnancy = (s: State, id: string) => s.cruz.find((c) => c.pet === id && c.st === 'sim' && !c.parto);
export const heatsOf = (s: State, id: string) => s.cios.filter((c) => c.pet === id).sort((a, b) => b.start.localeCompare(a.start));
export const pupsOf = (s: State, c: Mating) => s.fil.filter((f) => f.cruz === c.id);
export const partner = (s: State, c: Mating, id: string) => (c.pet === id ? c.par || 'Parceiro não informado' : pet(s, c.pet)?.name ?? (c.par || 'Parceira não informada'));
export const pupsText = (n: number) => pl(n, 'filhote', 'filhotes');

export function breedingSummary(s: State, p: Pet) {
  const g = pregnancy(s, p.id), o = openMating(s, p.id), c = heatsOf(s, p.id)[0], k = matingsOf(s, p.id)[0];
  if (g) return `Gestação: parto ${windowText(s, g) || 'sem data prevista'}`;
  if (o) return `Cruza ${rel(o.date)}, falta confirmar`;
  if (k?.parto && k.pet === p.id) return `Última ninhada ${rel(k.parto)}`;
  return c ? `Último cio ${rel(c.start)}` : k ? `Última cruza ${rel(k.date)}` : 'Cio, cruza e filhotes';
}
/** Kinship that the records can show: father, mother or child in common. Empty when none is known. */
export function kinship(a: Pet, b: Pet): string {
  const parent = (p: Pet, k: 'pai' | 'mae') => { const out = p[`${k}n`]; return p[k] || (out ? `n:${plain(out)}` : ''); };
  if ([a.pai, a.mae].includes(b.id) || [b.pai, b.mae].includes(a.id)) return 'pai ou mãe um do outro';
  return (['pai', 'mae'] as const).some((k) => parent(a, k) && parent(a, k) === parent(b, k)) ? 'irmãos, com pai ou mãe em comum' : '';
}
export function breedingReport(s: State, p: Pet): string[][] {
  const span = (a: string, b?: string) => fd(a) + (b ? ` a ${fd(b)}` : '');
  const end = (c: Mating) => (c.parto ? join([`Nascimento em ${fd(c.parto)}: ${pupsText(c.vivos || 0)}`, c.perd && pl(c.perd, 'perda', 'perdas')])
    : c.st === 'sim' ? `Gestação confirmada, parto ${windowText(s, c) || 'sem previsão'}` : c.st === 'nao' ? 'Não houve gestação' : 'Gestação não confirmada');
  return [...heatsOf(s, p.id).slice(0, 3).map((c) => ['Cio', span(c.start, c.end), c.note ?? '']),
    ...matingsOf(s, p.id).slice(0, 5).map((c) => [`Cruza com ${partner(s, c, p.id)}`, span(c.date, c.date2), end(c), c.note ?? ''])];
}
/** Points to talk about with the vet: [key, title, detail]. The app records them, never advises. */
export const CHECKLIST: [string, string, string][] = [
  ['geral', 'Avaliação de saúde e idade', 'Se o corpo já está pronto e se há algum risco para ela ou para ele'], ['vac', 'Vacinas e remédio de verme em dia', ''],
  ['exa', 'Exames de doenças transmissíveis', 'Nos cães, a brucelose é uma delas'], ['gen', 'Doenças hereditárias da raça', 'Nos dois, e a cor da pelagem quando importa'],
  ['par', 'Parentesco entre os dois', ''], ['des', 'Quem ajuda no parto e para onde vão os filhotes', 'Combine antes, com telefone de plantão'],
];
