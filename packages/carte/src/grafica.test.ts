import { describe, expect, it } from 'vitest';
import { creaMazzo } from './mazzo';
import { svgCarta, svgDorso } from './grafica';

describe('grafica delle carte', () => {
  it('produce un SVG diverso per ognuna delle 40 carte', () => {
    const svg = creaMazzo().map(svgCarta);
    expect(new Set(svg).size).toBe(40);
    for (const s of svg) {
      expect(s.startsWith('<svg')).toBe(true);
      expect(s.trimEnd().endsWith('</svg>')).toBe(true);
    }
  });

  it('scrive il nome sulle figure', () => {
    expect(svgCarta({ seme: 'spade', valore: 9 })).toContain('CAVALLO');
    expect(svgCarta({ seme: 'coppe', valore: 10 })).toContain('>RE<');
  });

  it('ha un dorso', () => {
    expect(svgDorso()).toContain('<svg');
  });
});
