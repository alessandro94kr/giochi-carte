import { type Carta, type Seme, type Valore } from '@giochi/carte';

/** Ordine di presa nel Tressette: 3 > 2 > Asso > Re > Cavallo > Fante > 7 > 6 > 5 > 4. */
const FORZA: Record<Valore, number> = { 3: 10, 2: 9, 1: 8, 10: 7, 9: 6, 8: 5, 7: 4, 6: 3, 5: 2, 4: 1 };

export function forza(c: Carta): number {
  return FORZA[c.valore];
}

/**
 * Punti in terzi, per restare negli interi: Asso = 3 (un punto),
 * 2, 3 e figure = 1 (un terzo), il resto 0. In un mazzo ci sono 32 terzi,
 * più 3 terzi per l'ultima presa: 35 terzi, cioè 11 punti e 2/3.
 */
export function terzi(c: Carta): number {
  if (c.valore === 1) return 3;
  if (c.valore === 2 || c.valore === 3 || c.valore >= 8) return 1;
  return 0;
}

export const TERZI_ULTIMA_PRESA = 3;

/** Punti interi validi a fine smazzata (i terzi avanzati si perdono). */
export function puntiDaTerzi(t: number): number {
  return Math.floor(t / 3);
}

/** Chi risponde deve seguire il seme di uscita, se ce l'ha. */
export function carteGiocabili(mano: readonly Carta[], semeUscita: Seme | null): Carta[] {
  if (!semeUscita) return [...mano];
  const stessoSeme = mano.filter((c) => c.seme === semeUscita);
  return stessoSeme.length > 0 ? stessoSeme : [...mano];
}

/** Indice (nella presa) della carta vincente: prende la più forte del seme di uscita. */
export function vincitorePresa(presa: readonly Carta[]): number {
  const uscita = presa[0];
  if (!uscita) throw new Error('Presa vuota');
  let migliore = 0;
  presa.forEach((c, i) => {
    if (c.seme === uscita.seme && forza(c) > forza(presa[migliore]!)) migliore = i;
  });
  return migliore;
}
