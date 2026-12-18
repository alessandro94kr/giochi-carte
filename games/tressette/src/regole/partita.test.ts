import { describe, expect, it } from 'vitest';
import { creaRng } from '@giochi/carte';
import { PartitaDue } from './partita';

const SEME_PROVA = 7;
const MOSSE_PRIMA = 6;
const UNA_PRESA = 2;

/** Gioca la prima carta giocabile di chi è di turno, finché non è passato `n` volte. */
function giocaMosse(p: PartitaDue, n: number): void {
  Array.from({ length: n }).forEach(() => p.gioca(p.turno, p.giocabili(p.turno)[0]!));
}

describe('annullare una mossa', () => {
  it('ripristina mani, mazzo, punti e turno come prima', () => {
    const p = new PartitaDue(creaRng(SEME_PROVA));
    giocaMosse(p, MOSSE_PRIMA);
    const foto = p.istantanea();
    const prima = JSON.stringify(foto);
    giocaMosse(p, UNA_PRESA);
    expect(JSON.stringify(p.istantanea())).not.toBe(prima);
    p.ripristina(foto);
    expect(JSON.stringify(p.istantanea())).toBe(prima);
  });

  it("l'istantanea non cambia se la partita va avanti", () => {
    const p = new PartitaDue(creaRng(SEME_PROVA));
    const foto = p.istantanea();
    const prima = JSON.stringify(foto);
    giocaMosse(p, UNA_PRESA);
    expect(JSON.stringify(foto)).toBe(prima);
  });
});
