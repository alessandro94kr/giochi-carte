import { describe, expect, it } from 'vitest';
import type { Carta } from '@giochi/carte';
import { puntiAccusi, trovaAccusi } from './accusi';

const c = (seme: Carta['seme'], valore: Carta['valore']): Carta => ({ seme, valore });

describe('accusi', () => {
  it('napoletana: Asso, Due e Tre dello stesso seme valgono 3', () => {
    const accusi = trovaAccusi([c('coppe', 1), c('coppe', 2), c('coppe', 3), c('spade', 7)]);
    expect(accusi).toHaveLength(1);
    expect(accusi[0]!.tipo).toBe('napoletana');
    expect(puntiAccusi(accusi)).toBe(3);
  });

  it('napoletana lunga: ogni carta in più della scala aggiunge un punto', () => {
    const mano = [c('denari', 1), c('denari', 2), c('denari', 3), c('denari', 4), c('denari', 5), c('denari', 7)];
    expect(puntiAccusi(trovaAccusi(mano))).toBe(5);
  });

  it('senza Asso non c\'è napoletana', () => {
    expect(trovaAccusi([c('bastoni', 2), c('bastoni', 3), c('bastoni', 4)])).toEqual([]);
  });

  it('buongioco: tre Assi 3 punti, quattro Tre 4 punti', () => {
    const mano = [c('coppe', 1), c('denari', 1), c('spade', 1), c('coppe', 3), c('denari', 3), c('spade', 3), c('bastoni', 3)];
    const accusi = trovaAccusi(mano);
    expect(accusi.map((a) => [a.tipo, a.punti])).toEqual([['buongioco', 3], ['buongioco', 4]]);
  });

  it('le combinazioni si sommano', () => {
    const mano = [c('coppe', 1), c('coppe', 2), c('coppe', 3), c('denari', 1), c('spade', 1)];
    expect(puntiAccusi(trovaAccusi(mano))).toBe(6);
  });
});

describe('accusi nella partita', () => {
  it('si contano solo con la variante attiva e si sommano al punteggio', async () => {
    const { creaRng } = await import('@giochi/carte');
    const { PartitaDue } = await import('./partita');
    // Cerca una smazzata con almeno un accuso, per seme fisso: riproducibile.
    const seme = Array.from({ length: 500 }, (_, i) => i).find((i) => new PartitaDue(creaRng(i), 0, true).accusi.some((a) => a.length > 0))!;
    const con = new PartitaDue(creaRng(seme), 0, true);
    const senza = new PartitaDue(creaRng(seme), 0, false);
    expect(senza.accusi).toEqual([[], []]);
    const attesi = con.accusi.map((a) => puntiAccusi(a));
    expect(con.punteggio()).toEqual(attesi);
    expect(senza.punteggio()).toEqual([0, 0]);
  });
});
