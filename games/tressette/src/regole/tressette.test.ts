import { describe, expect, it } from 'vitest';
import { type Carta, creaMazzo, creaRng } from '@giochi/carte';
import { carteGiocabili, terzi, vincitorePresa } from './tressette';
import { PartitaDue } from './partita';
import { sceltaIA } from './ia';

const c = (seme: Carta['seme'], valore: Carta['valore']): Carta => ({ seme, valore });

describe('regole del Tressette', () => {
  it('il mazzo vale 32 terzi', () => {
    expect(creaMazzo().reduce((s, x) => s + terzi(x), 0)).toBe(32);
  });

  it('il 3 prende il re, ma solo nel seme di uscita', () => {
    expect(vincitorePresa([c('coppe', 10), c('coppe', 3)])).toBe(1);
    expect(vincitorePresa([c('coppe', 4), c('spade', 3)])).toBe(0);
  });

  it('obbliga a rispondere al seme', () => {
    const mano = [c('coppe', 4), c('spade', 1), c('coppe', 9)];
    expect(carteGiocabili(mano, 'coppe')).toHaveLength(2);
    expect(carteGiocabili(mano, 'denari')).toHaveLength(3);
  });

  it('una partita IA contro IA finisce con 11 punti assegnati', () => {
    const p = new PartitaDue(creaRng(7));
    let mosse = 0;
    while (!p.finita) {
      p.gioca(p.turno, sceltaIA(p, p.turno));
      mosse++;
    }
    expect(mosse).toBe(40);
    const [a, b] = p.punteggio();
    expect(p.terziPresi[0]! + p.terziPresi[1]!).toBe(35);
    expect(a + b).toBeGreaterThanOrEqual(10);
    expect(a + b).toBeLessThanOrEqual(11);
  });
});
