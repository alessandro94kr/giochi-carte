/* eslint-disable ts-patterns/no-magic-numbers -- semi e numero di partite dei test */
import { describe, expect, it } from 'vitest';
import { creaRng } from '@giochi/carte';
import { PartitaDue } from './partita';
import { type Livello, sceltaIA } from './ia';

const CARTE_NEL_MAZZO = 40;

/** Gioca `n` smazzate tra due livelli, alternando chi apre; restituisce i punti totali di ciascuno. */
function torneo(a: Livello, b: Livello, n: number): [number, number] {
  const totali: [number, number] = [0, 0];
  Array.from({ length: n }).forEach((_, i) => {
    const p = new PartitaDue(creaRng(1000 + i), i % 2);
    const rng = creaRng(i);
    const livelli = [a, b];
    Array.from({ length: CARTE_NEL_MAZZO }).forEach(() => p.gioca(p.turno, sceltaIA(p, p.turno, livelli[p.turno]!, rng)));
    expect(p.finita).toBe(true);
    const [x, y] = p.punteggio();
    totali[0] += x;
    totali[1] += y;
  });
  return totali;
}

describe('IA', () => {
  it.each([1, 2, 3, 4] as const)('il livello %i gioca sempre carte valide fino alla fine', (livello) => {
    expect(() => torneo(livello, livello, 5)).not.toThrow();
  });

  it('il livello 2 batte il principiante', () => {
    const [forte, debole] = torneo(2, 1, 200);
    expect(forte).toBeGreaterThan(debole);
  });

  it('il livello 4 batte il principiante con margine', () => {
    const [forte, debole] = torneo(4, 1, 200);
    expect(forte).toBeGreaterThan(debole * 1.15);
  });

  it('il livello 4 non è peggio del livello 2', () => {
    const [esperto, medio] = torneo(4, 2, 200);
    expect(esperto).toBeGreaterThanOrEqual(medio);
  });
});
