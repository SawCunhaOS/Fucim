import { describe, expect, it } from 'vitest';
import { CARD, CARD_DARK } from './types';

type Rgb = [number, number, number];
const linear = (hex: string) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as Rgb;
const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const contrast = (a: string, b: string) => { const [hi, lo] = [luminance(linear(a)), luminance(linear(b))].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const dot = (m: Rgb, v: Rgb) => Math.max(0, m[0] * v[0] + m[1] * v[1] + m[2] * v[2]);
const lab = (c: Rgb): Rgb => {
  const [l, m, s] = ([[0.4122, 0.5363, 0.0514], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.63]] as Rgb[]).map((r) => Math.cbrt(dot(r, c)));
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
};
/** Machado et al. (2009), full deficiency, in linear RGB. */
const VISION: Record<string, Rgb[]> = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

/** Smallest OKLab distance between any two colours, as a kind of vision sees them. */
const closest = (colors: string[], k: string) => {
  const seen = colors.map((c) => lab(VISION[k].map((r) => dot(r, linear(c))) as Rgb));
  return Math.min(...seen.flatMap((a, i) => seen.slice(i + 1).map((b) => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))));
};
/** A translucent white row over a card: .k in today.css, #ffffff14. */
const row = (hex: string) => '#' + [1, 3, 5].map((i) => { const a = 0x14 / 255; return Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + 255 * a).toString(16).padStart(2, '0'); }).join('');

describe('cores dos cartões', () => {
  it.each(CARD)('texto secundário legível em %s (AAA, 7:1)', (c) => expect(contrast('#272d2f', c)).toBeGreaterThanOrEqual(7));
  it.each(Object.keys(VISION))('todas se distinguem: %s', (k) => {
    expect(closest(CARD, k)).toBeGreaterThan(6);
  });
});

describe('cores dos cartões no escuro', () => {
  const dark = CARD.map((c) => CARD_DARK[c]), LATE = '#300a08';
  it('cada cor tem o seu tom escuro', () => expect(dark.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true));
  it.each(dark)('texto legível em %s: 7:1 no cartão e 4,5:1 na linha', (c) => {
    expect(contrast('#dde3e2', c)).toBeGreaterThanOrEqual(7);
    expect(contrast('#dde3e2', row(c))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(Object.keys(VISION))('todas se distinguem: %s', (k) => expect(closest(dark, k)).toBeGreaterThan(6));
  it.each(dark)('o aviso vencido aparece em %s', (c) => {
    for (const k of Object.keys(VISION)) expect(closest([c, LATE], k)).toBeGreaterThan(9);
    expect(contrast('#ffbdb3', LATE)).toBeGreaterThanOrEqual(7);
  });
});
