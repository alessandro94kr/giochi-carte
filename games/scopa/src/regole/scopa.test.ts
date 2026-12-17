/* eslint-disable ts-patterns/no-magic-numbers -- carte e punteggi di esempio dei test */
import { describe, expect, it } from 'vitest';
import { type Carta, type Seme, type Valore, creaRng } from '@giochi/carte';
import { conta, presePossibili, primiera } from './scopa';
import { PartitaScopa } from './partita';
import { sceltaIA } from './ia';

const c = (valore: Valore, seme: Seme = 'coppe'): Carta => ({ seme, valore });

describe('prese possibili', () => {
  it('con una carta uguale si prende quella, anche se c’è una somma', () => {
    const tavolo = [c(3), c(4), c(7, 'spade')];
    expect(presePossibili(c(7), tavolo)).toEqual([[c(7, 'spade')]]);
  });

  it('con due carte uguali si sceglie quale', () => {
    expect(presePossibili(c(5), [c(5, 'spade'), c(5, 'bastoni')])).toHaveLength(2);
  });

  it('senza carte uguali si prendono le somme', () => {
    const prese = presePossibili(c(7), [c(1), c(2), c(4), c(3, 'spade'), c(6)]);
    const somme = prese.map((p) => p.map((x) => x.valore).sort());
    expect(somme).toEqual(expect.arrayContaining([[1, 6], [3, 4], [1, 2, 4]]));
    expect(prese.every((p) => p.reduce((s, x) => s + x.valore, 0) === 7)).toBe(true);
  });

  it('se niente fa il valore la carta resta in tavola', () => {
    expect(presePossibili(c(2), [c(5), c(6)])).toEqual([]);
  });
});

describe('punteggio', () => {
  it('primiera: la migliore di ogni seme, e senza un seme non vale', () => {
    expect(primiera([c(7, 'coppe'), c(7, 'denari'), c(6, 'spade'), c(1, 'bastoni'), c(5, 'coppe')])).toBe(21 + 21 + 18 + 16);
    expect(primiera([c(7, 'coppe'), c(7, 'denari'), c(7, 'spade')])).toBe(0);
  });

  it('conta carte, denari, settebello, primiera e scope', () => {
    const mio = [c(7, 'denari'), c(7, 'coppe'), c(7, 'spade'), c(7, 'bastoni'), c(2, 'denari')];
    const suo = [c(10, 'coppe'), c(3, 'spade')];
    const r = conta([mio, suo], [1, 2]);
    expect(r.punti).toEqual({ carte: 0, denari: 0, settebello: 0, primiera: 0 });
    expect(r.totale).toEqual([5, 2]);
  });

  it('a pari carte (20 e 20) il punto non va a nessuno', () => {
    const r = conta([Array.from({ length: 20 }, () => c(4)), Array.from({ length: 20 }, () => c(4, 'spade'))], [0, 0]);
    expect(r.punti.carte).toBeNull();
  });
});

describe('una mano intera', () => {
  it('si gioca fino in fondo e tutte le 40 carte finiscono nei mucchi', () => {
    [1, 2, 3, 4].forEach((livello) => {
      const rng = creaRng(livello * 11);
      const p = new PartitaScopa(rng, livello % 2);
      expect(p.tavolo).toHaveLength(4);
      expect(p.mani.map((m) => m.length)).toEqual([3, 3]);
      Array.from({ length: 36 }).forEach(() => {
        const s = sceltaIA(p, p.turno, livello as 1 | 2 | 3 | 4, rng);
        p.gioca(p.turno, s.carta, s.presa);
      });
      expect(p.finita).toBe(true);
      expect(p.mucchi[0]!.length + p.mucchi[1]!.length).toBe(40);
      const r = p.conteggio();
      expect(r.carte[0] + r.carte[1]).toBe(40);
    });
  });

  it('prendere è obbligatorio e con più prese bisogna sceglierne una', () => {
    const mazzo: Carta[] = [c(7), c(1), c(2), c(1, 'spade'), c(3), c(1, 'denari'), c(3, 'spade'), c(4), c(5), c(2, 'spade'), ...Array.from({ length: 30 }, () => c(10))];
    const p = new PartitaScopa(Math.random, 0, mazzo);
    expect(p.mani[0]).toEqual([c(7), c(2), c(3)]);
    expect(p.tavolo).toEqual([c(3, 'spade'), c(4), c(5), c(2, 'spade')]);
    expect(() => p.gioca(0, c(7))).toThrow();
    const esito = p.gioca(0, c(7), [c(3, 'spade'), c(4)]);
    expect(esito.presa).toHaveLength(2);
    expect(p.tavolo).toEqual([c(5), c(2, 'spade')]);
  });

  it('prendere tutto il tavolo è scopa, ma non con l’ultima carta della mano', () => {
    const mazzo: Carta[] = [c(5), c(1), c(2), c(1, 'spade'), c(3), c(1, 'denari'), c(5, 'spade'), c(10), c(10, 'spade'), c(10, 'denari')];
    const p = new PartitaScopa(Math.random, 0, mazzo);
    p.tavolo.splice(0, 4, c(5, 'spade'));
    const esito = p.gioca(0, c(5));
    expect(esito.scopa).toBe(true);
    expect(p.scope[0]).toBe(1);
  });

  it('annulla riporta tutto a prima', () => {
    const rng = creaRng(5);
    const p = new PartitaScopa(rng);
    const foto = p.istantanea();
    const prima = JSON.stringify(foto);
    const s = sceltaIA(p, 0, 2, rng);
    p.gioca(0, s.carta, s.presa);
    p.ripristina(foto);
    expect(JSON.stringify(p.istantanea())).toBe(prima);
  });
});

describe('IA', () => {
  it('l’esperto fa in media più punti del principiante', () => {
    const punti = Array.from({ length: 60 }).reduce<[number, number]>((acc, _, i) => {
      const rng = creaRng(100 + i);
      const p = new PartitaScopa(rng, i % 2);
      while (!p.finita) {
        const s = sceltaIA(p, p.turno, p.turno === 0 ? 4 : 1, rng);
        p.gioca(p.turno, s.carta, s.presa);
      }
      const [a, b] = p.conteggio().totale;
      return [acc[0] + a, acc[1] + b];
    }, [0, 0]);
    expect(punti[0]).toBeGreaterThan(punti[1] * 1.3);
  });

  it('prende la scopa quando può', () => {
    const mazzo: Carta[] = [c(7), c(1), c(2), c(1, 'spade'), c(3), c(1, 'denari'), c(3, 'spade'), c(4, 'spade'), c(10), c(10, 'spade'), ...Array.from({ length: 30 }, () => c(9))];
    const p = new PartitaScopa(Math.random, 0, mazzo);
    p.tavolo.splice(0, 4, c(3, 'spade'), c(4, 'spade'));
    expect(sceltaIA(p, 0, 2).carta).toEqual(c(7));
  });
});
