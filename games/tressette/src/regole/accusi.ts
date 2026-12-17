import { type Carta, SEMI, VALORI, type Valore } from '@giochi/carte';

/**
 * Accusi (variante facoltativa): combinazioni dichiarate con le 10 carte ricevute,
 * che valgono punti a parte rispetto alle prese.
 * - Napoletana: Asso, Due e Tre dello stesso seme = 3 punti; ogni carta che continua
 *   la scala (4, 5, 6…) aggiunge 1 punto.
 * - Buongioco: tre Assi, tre Due o tre Tre = 3 punti; tutti e quattro = 4 punti.
 */
export type TipoAccuso = 'napoletana' | 'buongioco';

export interface Accuso {
  tipo: TipoAccuso;
  punti: number;
  carte: Carta[];
}

const MINIMO_ACCUSO = 3;
/** Asso, Due e Tre: le prime tre carte della scala. */
const CARTE_DEL_BUONGIOCO: readonly Valore[] = VALORI.slice(0, MINIMO_ACCUSO);

/** Lunghezza della scala che parte dall'Asso in un seme. */
function scalaDallAsso(valori: ReadonlySet<number>): number {
  const primoMancante = VALORI.find((v) => !valori.has(v));
  return primoMancante === undefined ? VALORI.length : primoMancante - 1;
}

export function trovaAccusi(mano: readonly Carta[]): Accuso[] {
  const napoletane = SEMI.flatMap((seme): Accuso[] => {
    const delSeme = mano.filter((c) => c.seme === seme);
    const lunghezza = scalaDallAsso(new Set(delSeme.map((c) => c.valore)));
    if (lunghezza < MINIMO_ACCUSO) return [];
    const carte = delSeme.filter((c) => c.valore <= lunghezza).sort((a, b) => a.valore - b.valore);
    return [{ tipo: 'napoletana', punti: lunghezza, carte }];
  });
  const buongiochi = CARTE_DEL_BUONGIOCO.flatMap((valore): Accuso[] => {
    const carte = mano.filter((c) => c.valore === valore);
    return carte.length >= MINIMO_ACCUSO ? [{ tipo: 'buongioco', punti: carte.length, carte }] : [];
  });
  return [...napoletane, ...buongiochi];
}

export function puntiAccusi(accusi: readonly Accuso[]): number {
  return accusi.reduce((somma, a) => somma + a.punti, 0);
}
