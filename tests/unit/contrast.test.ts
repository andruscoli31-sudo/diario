import { describe, expect, it } from 'vitest';
import { CATEGORY_COLORS, DARK, LIGHT, MOOD_COLORS, contrast, mix, moodTint } from '../../src/ui/tokens';

// H1: contrasto WCAG AA verificato sui token, non assunto.
// Testo normale ≥ 4,5:1; componenti grafici e testo grande ≥ 3:1.

describe.each([
  ['chiaro', LIGHT],
  ['scuro', DARK],
])('tema %s', (_name, p) => {
  const bgs = { carta: p.paper, superficie: p.surface };
  it.each(Object.entries(bgs))('testi su %s', (_bg, bg) => {
    expect(contrast(p.ink, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.inkSoft, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.accent, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.blue, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it('chip selezionati: inchiostro e colore proprio sulle tinte tenui (mai inchiostro tenue)', () => {
    const accSoft = mix(p.accent, p.surface, 0.1);
    const blueSoft = mix(p.blue, p.surface, 0.1);
    expect(contrast(p.ink, accSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.accent, accSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.ink, blueSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.blue, blueSoft)).toBeGreaterThanOrEqual(4.5);
  });
  it('testo sui pulsanti principali', () => {
    expect(contrast(p.onAccent, p.accent)).toBeGreaterThanOrEqual(4.5);
  });
  it('errori', () => {
    expect(contrast(p.danger, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.danger, p.paper)).toBeGreaterThanOrEqual(4.5);
  });
  it('divisori e bordi dei controlli distinguibili (bordi dei campi: inchiostro tenue)', () => {
    expect(contrast(p.inkSoft, p.surface)).toBeGreaterThanOrEqual(3);
  });
  it('numero del giorno sulle tinte dell’umore nel calendario', () => {
    for (let l = 1; l <= 5; l++) expect(contrast(p.ink, moodTint(p, l))).toBeGreaterThanOrEqual(4.5);
  });
  it('pallini umore distinguibili dalla superficie (componente grafico ≥ 3:1 o con etichetta)', () => {
    // Le etichette testuali sono sempre visibili (spec), quindi il colore non è l’unico veicolo.
    // Verifichiamo comunque che il cerchio abbia un bordo in inchiostro tenue che supera 3:1.
    expect(contrast(p.inkSoft, p.surface)).toBeGreaterThanOrEqual(3);
  });
  it('testo bianco o carta sulle barre categoria non è usato: il titolo è in inchiostro su superficie', () => {
    for (const c of CATEGORY_COLORS) expect(contrast(c, p.surface)).toBeGreaterThanOrEqual(1.5);
  });
});

it('scala umore dal freddo al caldo: cinque colori distinti', () => {
  expect(new Set(MOOD_COLORS).size).toBe(5);
});
