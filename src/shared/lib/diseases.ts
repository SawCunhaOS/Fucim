import data from '@/shared/data/diseases.json';
import { fd } from './dates';
import { join } from './text';
import type { Cure, Ill, IllState, Species, State, Treatment } from './types';

export interface Source { titulo: string; url: string }
/** General information, written from the sources in `fontes`. It is never matched against what the person recorded: the app does not diagnose. */
export interface Disease {
  k: string; sp: string[]; nome: string; outro: string; oque: string; sinais: string[]; prevenir: string;
  urgente: boolean; urgencia: string; /** can pass to people */ gente: boolean; gentetxt: string; /** who is more likely to have it */ risco: string[];
  /** the name vets use */ tec: string; cura: Exclude<Cure, ''>; /** false when there is nothing to treat, as in rabies */ trata: boolean; /** answers "is there a cure?" */ curatxt: string; fontes: Source[];
}
interface Emergency { sinais: string[]; fontes: Source[] }
export const DISEASES = data.doencas as Disease[];
export const EMERGENCY = data.emergencia as Partial<Record<Species, Emergency>>;
export const diseasesOf = (sp: Species) => DISEASES.filter((d) => d.sp.includes(sp)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export const MANY: Record<Species, string> = { gato: 'gatos', cachorro: 'cachorros', coelho: 'coelhos', ave: 'aves', outro: 'bichos' };

export const ILL_STATES: [IllState, string][] = [['sim', 'Confirmada'], ['suspeita', 'Suspeita'], ['nao', 'Não confirmada']];
export const ILL_HINTS: Record<IllState, string> = { sim: 'O veterinário disse que ele tem ou teve.', suspeita: 'Ainda falta exame ou resposta do veterinário.', nao: 'O veterinário investigou e não confirmou.' };
/** What can be said about the treatment: "cured" is never offered for what has no cure. */
export const treatments = (cura: Cure): [Treatment, string][] => [['', 'Não sei'], ['sem', 'Sem tratamento'], ['tratando', cura === 'nao' ? 'Em tratamento para controlar' : 'Em tratamento'], cura === 'nao' ? ['controlada', 'Controlada, sem sinais agora'] : ['curado', 'Curado com o tratamento']];
/** One line for the person who cares: "Confirmada, em tratamento". */
export const illText = (x: Ill) => join([ILL_STATES.find(([k]) => k === x.st)![1], x.st === 'sim' && x.tr && treatments(x.cura).find(([k]) => k === x.tr)?.[1].toLowerCase(), x.st === 'sim' && x.cura === 'nao' && 'não tem cura']);
/** Confirmed and without a cure: for life, so it is always in sight. */
export const forLife = (s: State, id: string) => illsOf(s, id).filter((x) => x.st === 'sim' && x.cura === 'nao');

const rank = (x: Ill) => (x.st === 'sim' ? (x.cura === 'nao' ? 0 : x.tr === 'curado' ? 3 : 1) : x.st === 'suspeita' ? 2 : 4);
/** No cure first, then what is being treated, what is suspected, what is over and what was ruled out. */
export const illsOf = (s: State, id: string): Ill[] => s.ills.filter((x) => x.pet === id).sort((a, b) => rank(a) - rank(b) || b.date.localeCompare(a.date));

export const ILL_SOURCE = 'Informações relatadas pelo tutor, a conferir em consulta.';
/** The same record in the words a vet uses: name, diagnosis, treatment, dates and remarks. */
export function illReport(x: Ill): [name: string, diagnosis: string, therapy: string, dates: string, note: string] {
  const yes = x.st === 'sim', none = DISEASES.find((d) => d.k === x.k)?.trata === false;
  const therapy = !yes || none ? '' : { '': 'Tratamento não informado', sem: 'Sem tratamento no momento', tratando: x.cura === 'nao' ? 'Em tratamento de controle' : 'Em tratamento', controlada: 'Controlada, sem sinais clínicos no momento', curado: 'Tratamento concluído, cura relatada' }[x.tr];
  return [x.tec || x.name, join([{ sim: 'Diagnóstico confirmado', suspeita: 'Suspeita clínica', nao: 'Suspeita não confirmada' }[x.st], yes && x.cura === 'nao' && 'sem cura conhecida']), therapy, join([x.date && `Início: ${fd(x.date)}`, x.fim && `Cura: ${fd(x.fim)}`]), x.note ?? ''];
}
