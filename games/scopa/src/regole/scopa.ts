/**
 * Regole della Scopa a due giocatori: quali prese si possono fare con una carta e come si contano i punti.
 * Logica pura, senza grafica: la usano la partita, l'IA e i test.
 */
import { type Carta, SEMI, type Valore, stessaCarta } from '@giochi/carte';

/** Valori della primiera: il 7 vale di più, poi il 6, l'Asso, il 5… le figure valgono 10. */
// eslint-disable-next-line ts-patterns/no-magic-numbers -- tabella della primiera: sono i dati della regola
const VALORE_PRIMIERA: Record<Valore, number> = { 1: 16, 2: 12, 3: 13, 4: 14, 5: 15, 6: 18, 7: 21, 8: 10, 9: 10, 10: 10 };

const SETTE: Valore = 7;
/** Il Settebello: il 7 di denari, da solo vale un punto. */
export const SETTEBELLO: Carta = { seme: 'denari', valore: SETTE };

/** Metà del mazzo e dei denari: chi supera questi numeri ha già il punto in tasca. */
export const META_CARTE = 20;
export const META_DENARI = 5;

export function eSettebello(c: Carta): boolean {
  return stessaCarta(c, SETTEBELLO);
}

/**
 * Tutte le prese possibili giocando `carta` sul `tavolo`.
 * Se sul tavolo c'è una carta dello stesso valore si deve prendere quella (una sola, a scelta se ce n'è più d'una);
 * altrimenti si possono prendere più carte la cui somma fa il valore giocato. Vuoto = la carta resta sul tavolo.
 */
export function presePossibili(carta: Carta, tavolo: readonly Carta[]): Carta[][] {
  const uguali = tavolo.filter((c) => c.valore === carta.valore);
  if (uguali.length > 0) return uguali.map((c) => [c]);
  const risultati: Carta[][] = [];
  const cerca = (da: number, resto: number, scelte: Carta[]): void => {
    if (resto === 0) {
      if (scelte.length > 1) risultati.push([...scelte]);
      return;
    }
    tavolo.slice(da).forEach((c, i) => {
      if (c.valore <= resto) cerca(da + i + 1, resto - c.valore, [...scelte, c]);
    });
  };
  cerca(0, carta.valore, []);
  return risultati;
}

/** Vero se le due prese contengono le stesse carte (in qualsiasi ordine). */
export function stessaPresa(a: readonly Carta[], b: readonly Carta[]): boolean {
  return a.length === b.length && a.every((x) => b.some((y) => stessaCarta(x, y)));
}

/** Primiera di un mucchio: la carta migliore di ogni seme. Senza tutti e quattro i semi non vale (0). */
export function primiera(carte: readonly Carta[]): number {
  const migliori = SEMI.map((seme) => Math.max(0, ...carte.filter((c) => c.seme === seme).map((c) => VALORE_PRIMIERA[c.valore])));
  return migliori.some((v) => v === 0) ? 0 : migliori.reduce((a, b) => a + b, 0);
}

export function valorePrimiera(c: Carta): number {
  return VALORE_PRIMIERA[c.valore];
}

/** Chi vince una voce: 0, 1 o null se pari. */
export type Vincitore = 0 | 1 | null;

function chiHaDiPiu(a: number, b: number): Vincitore {
  if (a === b) return null;
  return a > b ? 0 : 1;
}

/** Conteggio di fine mano, voce per voce, per il riepilogo. */
export interface Conteggio {
  carte: [number, number];
  denari: [number, number];
  /** Chi ha il Settebello. */
  settebello: Vincitore;
  primiera: [number, number];
  scope: [number, number];
  /** Chi fa il punto di ciascuna voce. */
  punti: { carte: Vincitore; denari: Vincitore; settebello: Vincitore; primiera: Vincitore };
  totale: [number, number];
}

export function conta(mucchi: readonly [readonly Carta[], readonly Carta[]], scope: readonly [number, number]): Conteggio {
  const carte: [number, number] = [mucchi[0].length, mucchi[1].length];
  const denari = mucchi.map((m) => m.filter((c) => c.seme === 'denari').length) as [number, number];
  const pr = mucchi.map((m) => primiera(m)) as [number, number];
  const chi = mucchi.findIndex((m) => m.some(eSettebello));
  const settebello: Vincitore = chi === 0 || chi === 1 ? chi : null;
  const punti = {
    // Con 20 carte a testa (o 5 denari a testa) il punto non va a nessuno.
    carte: chiHaDiPiu(carte[0], carte[1]),
    denari: chiHaDiPiu(denari[0], denari[1]),
    settebello,
    primiera: chiHaDiPiu(pr[0], pr[1]),
  };
  const totale: [number, number] = [scope[0], scope[1]];
  Object.values(punti).forEach((v) => {
    if (v !== null) totale[v] += 1;
  });
  return { carte, denari, settebello, primiera: pr, scope: [scope[0], scope[1]], punti, totale };
}
