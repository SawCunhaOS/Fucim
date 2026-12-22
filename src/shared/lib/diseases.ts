import data from '@/shared/data/diseases.json';
import type { Species } from './types';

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
