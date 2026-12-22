import { parseTimes } from '@/shared/lib/dates';
import type { Field, FormDef, Value, Values } from './types';

/** What the inputs start with: numbers written the Brazilian way, and always one of the options in a list. */
export function initial(f: Field): Value {
  const v = f.value;
  if (f.type === 'chk' || f.type === 'seg') return !!v;
  if (f.type === 'pets' || f.type === 'chips') return Array.isArray(v) ? v : [];
  if (f.type === 'sel') return f.pairs.some(([id]) => id === v) ? v! : f.pairs[0]?.[0] ?? '';
  if (typeof v === 'number') return (f.type === 'money' ? v.toFixed(2) : String(v)).replace('.', ',');
  return v ?? '';
}
const THOUSANDS = /^\d{1,3}(\.\d{3})+$/;
/** From what was typed to real values, with a clear message for each field that needs fixing. */
export function parse(def: FormDef, raw: Values): { values: Values; errors: Record<string, string> } {
  const values: Values = {}, errors: Record<string, string> = {};
  for (const { id, label, type, optional } of def.fields) {
    let x = raw[id];
    if (typeof x === 'string' && type !== 'image' && type !== 'doc') x = x.trim();
    if (type === 'money' && (x || !optional)) {
      let t = String(x).replace(/R\$|\s/g, '');
      if (t.includes(',') || THOUSANDS.test(t)) t = t.replace(/\./g, '').replace(',', '.');
      if (/^\d+(\.\d{1,2})?$/.test(t)) x = Number(t); else errors[id] = 'Escreva o valor assim: 89,90.';
    }
    if (type === 'num' && (x || !optional)) {
      const t = String(x), dotted = THOUSANDS.test(t);
      // "1.210" in kilos is ambiguous between 1,21 kg and more than a ton: ask instead of guessing
      if (dotted && /kg/.test(label)) { errors[id] = 'Use vírgula para as gramas: 1,210. Para mil quilos, escreva 1000.'; values[id] = x; continue; }
      const n = Number((t.includes(',') || dotted ? t.replace(/\./g, '') : t).replace(',', '.'));
      if (t && Number.isFinite(n) && (n > 0 || (n === 0 && id === 'left'))) x = n; else errors[id] = 'Informe um número maior que zero.';
    }
    if (type === 'times') { const t = parseTimes(String(x)); if (t) x = t.join(', '); else errors[id] = 'Escreva as horas assim: 8h e 20h, ou 08:00, 20:00.'; }
    if ((type === 'text' || type === 'date' || type === 'datetime-local') && !optional && !x) errors[id] = `Preencha "${label}".`;
    if (type === 'who' && !x) errors[id] = 'Escolha o bicho.';
    values[id] = x;
  }
  if (!Object.keys(errors).length) { const c = def.check?.(values); if (c) errors[c[0]] = c[1]; }
  return { values, errors };
}
