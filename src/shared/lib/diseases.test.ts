import { describe, expect, it } from 'vitest';
import { DISEASES, EMERGENCY, diseasesOf } from './diseases';

const words = DISEASES.map((d) => ({ k: d.k, text: [d.nome, d.oque, ...d.sinais, d.prevenir, d.curatxt, d.urgencia, d.gentetxt, ...d.risco].join(' ') }));
describe('doenças', () => {
  it('cada uma tem texto, sinais e fonte', () => {
    expect(new Set(DISEASES.map((d) => d.k)).size).toBe(DISEASES.length);
    for (const d of DISEASES) { expect(d.sinais.length, d.k).toBeGreaterThan(2); expect(d.oque && d.prevenir && d.curatxt && d.tec && ['pode', 'nao'].includes(d.cura), d.k).toBeTruthy(); expect(d.fontes.length, d.k).toBeGreaterThan(0); d.fontes.forEach((x) => expect(x.url).toMatch(/^https:\/\//)); if (d.gente) expect(d.gentetxt, d.k).toBeTruthy(); if (d.urgente) expect(d.urgencia, d.k).toBeTruthy(); }
  });
  it('gato, cachorro, coelho e ave têm lista e sinais de emergência', () => { for (const sp of ['gato', 'cachorro', 'coelho', 'ave'] as const) { expect(diseasesOf(sp).length).toBeGreaterThan(4); expect(EMERGENCY[sp]!.sinais.length).toBeGreaterThan(4); } expect(diseasesOf('outro')).toEqual([]); });
  it('nunca traz dose nem remédio', () => { for (const { k, text } of words) expect(text, k).not.toMatch(/\d\s?(mg|ml|mcg|gotas|comprimidos?)\b|ivermectina|antibiótico|dipirona|paracetamol|dexametasona|prednis/i); });
  it('fala a língua de todo mundo', () => { for (const { k, text } of words) expect(text, k).not.toMatch(/apatia|anorexia|icter[íi]cia|dispneia|dis[úu]ria|hemat[úu]ria|mucosa|zoono(?!ses\)\.)|ectoparasit|letargia|prostra|secreç|imunossup|profilax|assintom|cut[âa]ne|crônic|edema|lesões|lesão|neurol[óo]gic|sistêmic/i); });
});
