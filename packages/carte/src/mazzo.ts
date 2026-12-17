/** Mazzo italiano da 40 carte (semi napoletani/piacentini), condiviso da Tressette, Briscola e Scopa. */

export const SEMI = ['coppe', 'denari', 'spade', 'bastoni'] as const;
export type Seme = (typeof SEMI)[number];

/** 1 = Asso, 2..7 numeri, 8 = Fante, 9 = Cavallo, 10 = Re. */
export type Valore = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export const VALORI: readonly Valore[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export interface Carta {
  readonly seme: Seme;
  readonly valore: Valore;
}

const NOMI: Record<Valore, string> = {
  1: 'Asso', 2: 'Due', 3: 'Tre', 4: 'Quattro', 5: 'Cinque',
  6: 'Sei', 7: 'Sette', 8: 'Fante', 9: 'Cavallo', 10: 'Re',
};

export function nomeCarta(c: Carta): string {
  return `${NOMI[c.valore]} di ${c.seme}`;
}

/** Chiave stabile, utile per texture e confronti (es. "denari-7"). */
export function idCarta(c: Carta): string {
  return `${c.seme}-${c.valore}`;
}

export function stessaCarta(a: Carta, b: Carta): boolean {
  return a.seme === b.seme && a.valore === b.valore;
}

export function creaMazzo(): Carta[] {
  return SEMI.flatMap((seme) => VALORI.map((valore) => ({ seme, valore })));
}

/** Generatore pseudo-casuale con seme (mulberry32): partite riproducibili nei test e nei replay. */
export function creaRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates: restituisce una copia mescolata. */
export function mischia<T>(carte: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...carte];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Distribuisce `perGiocatore` carte a ciascuno, a turno, dalla cima del mazzo. */
export function distribuisci(mazzo: Carta[], giocatori: number, perGiocatore: number): Carta[][] {
  if (giocatori * perGiocatore > mazzo.length) throw new Error('Carte insufficienti');
  const mani: Carta[][] = Array.from({ length: giocatori }, () => []);
  for (let k = 0; k < perGiocatore; k++) {
    for (let g = 0; g < giocatori; g++) mani[g]!.push(mazzo.shift()!);
  }
  return mani;
}
