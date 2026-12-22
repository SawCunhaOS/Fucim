import { describe, expect, it } from 'vitest';
import { FREE, amountText, doseText, readDose } from './dose';

describe('quanto dar', () => {
  it.each([['1/2', '½'], ['1 1/2', '1 ½'], ['1½', '1 ½'], ['2.5', '2,5'], ['0,25', '0,25'], [' 3 ', '3']])('%s vira %s', (a, b) => { expect(amountText(a)).toBe(b); });
  it.each(['', '0', '-1', 'meio', '1.500', '1/3', '2 a 3', '0,125', '1,5,2'])('não adivinha: "%s"', (a) => { expect(amountText(a)).toBe(''); });
  it('concorda com a quantidade', () => {
    expect([doseText('½', 'comprimido'), doseText('1', 'gota'), doseText('5', 'gota'), doseText('1 ½', 'comprimido'), doseText('2.5', 'ml')]).toEqual(['½ comprimido', '1 gota', '5 gotas', '1 ½ comprimidos', '2,5 ml']);
  });
  it('abre para editar sem mudar o texto', () => {
    for (const t of ['½ comprimido', '1 ½ comprimidos', '2,5 ml', '5 gotas', '1 aplicação']) { const { qt, un } = readDose(t); expect(doseText(qt, un)).toBe(t); }
    for (const t of ['Como na receita', '2.5 ml', '1 comprimido de manhã', '2 comprimido', 'meio comprimido', '1']) expect(readDose(t)).toEqual({ qt: '', un: FREE });
    expect(readDose('')).toEqual({ qt: '', un: '' });
  });
});
