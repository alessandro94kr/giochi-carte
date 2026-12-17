/* eslint-disable ts-patterns/no-magic-numbers -- valori delle carte usati come dati di prova */
import { describe, expect, it } from 'vitest';
import { creaMazzo } from './mazzo';
import { svgCarta, svgDorso } from './grafica';

describe('grafica delle carte', () => {
  it('produce un SVG diverso per ognuna delle 40 carte', () => {
    const svg = creaMazzo().map((c) => svgCarta(c));
    expect(new Set(svg).size).toBe(40);
    expect(svg.every((s) => s.startsWith('<svg') && s.trimEnd().endsWith('</svg>'))).toBe(true);
  });

  it('scrive il nome sulle figure', () => {
    expect(svgCarta({ seme: 'spade', valore: 9 })).toContain('CAVALLO');
    expect(svgCarta({ seme: 'coppe', valore: 10 })).toContain('>RE<');
  });

  it('con lo stile a lettere usa J, Kn, K e i nomi inglesi', () => {
    const cavallo = svgCarta({ seme: 'spade', valore: 9 }, 'lettere');
    expect(cavallo).toContain('>Kn<');
    expect(cavallo).toContain('KNIGHT');
    expect(svgCarta({ seme: 'coppe', valore: 10 }, 'lettere')).toContain('>KING<');
    expect(svgCarta({ seme: 'denari', valore: 7 }, 'lettere')).toBe(svgCarta({ seme: 'denari', valore: 7 }));
  });

  it('ha un dorso', () => {
    expect(svgDorso()).toContain('<svg');
  });
});
