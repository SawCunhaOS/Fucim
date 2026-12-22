import data from '@/shared/data/diseases.json';
import type { Ill, IllState, Species, State } from './types';

export interface Source { titulo: string; url: string }
/** General information, written from the sources in `fontes`. It is never matched against what the person recorded: the app does not diagnose. */
export interface Disease {
  k: string; sp: string[]; nome: string; outro: string; oque: string; sinais: string[]; prevenir: string;
  urgente: boolean; urgencia: string; /** can pass to people */ gente: boolean; gentetxt: string; /** who is more likely to have it */ risco: string[]; fontes: Source[];
}
interface Emergency { sinais: string[]; fontes: Source[] }
export const DISEASES = data.doencas as Disease[];
export const EMERGENCY = data.emergencia as Partial<Record<Species, Emergency>>;
export const diseasesOf = (sp: Species) => DISEASES.filter((d) => d.sp.includes(sp)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export const MANY: Record<Species, string> = { gato: 'gatos', cachorro: 'cachorros', coelho: 'coelhos', ave: 'aves', outro: 'bichos' };

export const ILL_STATES: [IllState, string][] = [['duvida', 'Quero perguntar'], ['tem', 'O veterinário confirmou'], ['teve', 'Já teve']];
/** For the report: says who is talking, so a doubt is never read as a diagnosis. */
export const ILL_REPORT: Record<IllState, string> = { duvida: 'Dúvida de quem cuida, sem confirmação', tem: 'Confirmada por veterinário, segundo quem cuida', teve: 'Já teve, segundo quem cuida' };
/** "Calazar (Leishmaniose visceral)": the everyday name, and the one the vet uses. */
export const fullName = (d: Pick<Disease, 'nome' | 'outro'>) => (d.outro ? `${d.nome} (${d.outro})` : d.nome);
const ORDER = ['duvida', 'tem', 'teve'];
export const illsOf = (s: State, id: string): Ill[] => s.ills.filter((x) => x.pet === id).sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || b.date.localeCompare(a.date));
