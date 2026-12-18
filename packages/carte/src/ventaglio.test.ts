import { describe, expect, it } from 'vitest';
import { ventaglio } from './ventaglio';

describe('ventaglio', () => {
  it('è simmetrico e con la carta centrale più in alto', () => {
    const pos = ventaglio(3, { cx: 100, cy: 500, raggio: 800, passo: 5 });
    expect(pos[1]).toEqual({ x: 100, y: 500, angolo: 0 });
    expect(pos[0]!.x + pos[2]!.x).toBeCloseTo(200);
    expect(pos[0]!.y).toBeGreaterThan(500);
    expect(pos[0]!.angolo).toBe(-5);
  });

  it('capovolto: le carte laterali salgono e ruotano al contrario', () => {
    const pos = ventaglio(2, { cx: 0, cy: 100, raggio: 500, passo: 4, capovolto: true });
    expect(pos[0]!.y).toBeLessThan(100);
    expect(pos[0]!.angolo).toBe(2);
  });
});
