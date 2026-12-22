import { active } from '@/shared/lib/care';
import type { State } from '@/shared/lib/types';
import { BREEDING } from './breeding';
import { RECORDS } from './records';
import { SETUP } from './setup';
import type { FormBuilder, FormDef, Need } from './types';

export const FORMS: Record<string, FormBuilder> = { ...RECORDS, ...SETUP, ...BREEDING };
export const hasForm = (k: string) => Object.hasOwn(FORMS, k);
/** Forms about something that must still exist to be opened. */
const NEEDS_PET = ['plano', 'jeito'];
export const canOpen = (s: State, k: string, a: string) => hasForm(k) && (!NEEDS_PET.includes(k) || s.pets.some((p) => p.id === a));

const FIRST: Record<Need, [form: string, what: string]> = { pets: ['pet', 'o bicho'], foods: ['racao', 'a ração'], boxes: ['caixa', 'a caixa de areia'], meds: ['remedio', 'o remédio'] };
const WHY: Record<string, string> = { refeicao: 'registrar a refeição', areia: 'registrar a areia', vacina: 'registrar a dose', consulta: 'registrar a ida ao veterinário', peso: 'registrar o peso', remedio: 'cadastrar o remédio', dose: 'registrar a dose', cuidado: 'registrar o cuidado', rotina: 'criar a rotina', sintoma: 'anotar o sintoma', doenca: 'marcar a doença', doc: 'guardar a imagem', clinica: 'cadastrar a clínica' };
/** The record that must exist before this form makes sense; after saving it, the form asked for opens again. */
export function missing(s: State, k: string, def: FormDef): { form: string; why: string } | undefined {
  const n = def.need?.find((x) => (x === 'meds' ? !def.any : !(x === 'pets' ? active(s) : s[x]).length));
  return n && { form: FIRST[n][0], why: `Para ${WHY[k] ?? 'continuar'}, cadastre ${FIRST[n][1]} primeiro.` };
}
