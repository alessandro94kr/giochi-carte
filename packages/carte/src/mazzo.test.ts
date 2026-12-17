import { describe, expect, it } from 'vitest';
import { creaMazzo, creaRng, distribuisci, idCarta, mischia } from './mazzo';

describe('mazzo', () => {
  it('ha 40 carte tutte diverse', () => {
    const m = creaMazzo();
    expect(m).toHaveLength(40);
    expect(new Set(m.map(idCarta)).size).toBe(40);
  });

  it('mischia in modo riproducibile con lo stesso seme', () => {
    const a = mischia(creaMazzo(), creaRng(42)).map(idCarta);
    const b = mischia(creaMazzo(), creaRng(42)).map(idCarta);
    expect(a).toEqual(b);
    expect(a).not.toEqual(creaMazzo().map(idCarta));
  });

  it('distribuisce 10 carte a 4 giocatori', () => {
    const mazzo = creaMazzo();
    const mani = distribuisci(mazzo, 4, 10);
    expect(mani.map((m) => m.length)).toEqual([10, 10, 10, 10]);
    expect(mazzo).toHaveLength(0);
  });
});
