import { join } from './text';

const LABELS: Record<string, string> = { comprimido: 'Comprimido', ml: 'Líquido (ml)', gota: 'Gotas', capsula: 'Cápsula', sache: 'Sachê (pacotinho)', aplicacao: 'Pomada ou spray' };
/** What each measure means, in everyday words. */
export const UNIT_HINTS: Record<string, string> = {
  comprimido: '½ é meio, ¼ é um quarto', ml: 'ml é a medida marcada na seringa ou no copinho. Ex.: 2,5', gota: 'quantas gotas', capsula: 'quantas cápsulas, inteiras', sache: 'quantos pacotinhos', aplicacao: 'quantas vezes passar em cada horário',
};
/** Units offered for what the vet prescribed: [key, one, many]. */
const UNITS: [string, string, string][] = [['comprimido', 'comprimido', 'comprimidos'], ['ml', 'ml', 'ml'], ['gota', 'gota', 'gotas'], ['capsula', 'cápsula', 'cápsulas'], ['sache', 'sachê', 'sachês'], ['aplicacao', 'aplicação', 'aplicações']];
export const FREE = 'livre';
export const UNIT_OPTIONS: [string, string][] = [...UNITS.map(([k]): [string, string] => [k, LABELS[k]]), [FREE, 'Escrever do meu jeito']];
/** Amounts one touch away. Only shortcuts for typing: the app never says how much to give. */
export const QUICK: Record<string, string[]> = { comprimido: ['¼', '½', '1', '1 ½', '2'] };

const HALVES: Record<string, string> = { '1/4': '¼', '1/2': '½', '3/4': '¾' };
/** "1/2" becomes "½" and "2.5" becomes "2,5". Empty when it is not a clear amount, so the form asks: a dose is never guessed. */
export function amountText(typed: string): string {
  const t = typed.trim().replace(/\s+/g, ' ').replace(/\b[13]\/[24]\b/g, (x) => HALVES[x] ?? x).replace(/^(\d+)([¼½¾])$/, '$1 $2');
  if (/^([1-9]\d{0,3} )?[¼½¾]$/.test(t)) return t;
  return /^\d{1,4}([.,]\d{1,2})?$/.test(t) && Number(t.replace(',', '.')) > 0 ? t.replace('.', ',') : '';
}
/** "2,5" and "ml" become "2,5 ml", the same text that was always saved. */
export function doseText(amount: string, unit: string): string {
  const u = UNITS.find(([k]) => k === unit), a = amountText(amount);
  if (!u || !a) return '';
  return `${a} ${/^(0,\d+|1|[¼½¾])$/.test(a) ? u[1] : u[2]}`;
}
/** Back to amount and unit, to edit. Anything else, as the older records, stays as free text. */
export function readDose(text = ''): { qt: string; un: string } {
  const m = /^(.+?) (\S+)$/.exec(text), u = m && UNITS.find(([, one, many]) => one === m[2] || many === m[2]);
  return u && doseText(m[1], u[0]) === text ? { qt: m[1], un: u[0] } : { qt: '', un: text ? FREE : '' };
}
/** What to give and how, in one line. */
export const howMuch = (m: { dose?: string; obs?: string }) => join([m.dose, m.obs], '. ');
