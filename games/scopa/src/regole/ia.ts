/**
 * Avversari della Scopa a quattro livelli:
 * 1 = principiante: prende quello che vede, spesso a caso, e non pensa a cosa lascia in tavola;
 * 2 = sceglie la presa che vale di più (Settebello, denari, sette) e cerca di non lasciare scope facili;
 * 3 = in più ricorda le carte uscite, quindi sa quali carte può ancora avere l'avversario;
 * 4 = in più, all'ultima distribuzione (quando sa esattamente cosa ha in mano l'avversario), calcola il finale esatto.
 */
import { type Carta, type Valore, VALORI, creaMazzo, stessaCarta } from '@giochi/carte';
import { type PartitaScopa } from './partita';
import { eSettebello, presePossibili } from './scopa';

export type Livello = 1 | 2 | 3 | 4;

export interface Scelta {
  carta: Carta;
  presa: Carta[];
}

/* Pesi della valutazione, in "punti" approssimati: una scopa è un punto pieno, le altre voci si dividono tra le carte. */
const PESO_CARTA = 0.12;
const PESO_DENARO = 0.25;
const PESO_SETTEBELLO = 1.2;
const PESO_SCOPA = 1.6;
// eslint-disable-next-line ts-patterns/no-magic-numbers -- peso di ogni carta per la primiera (7, 6 e Asso contano di più)
const PESO_PRIMIERA: Partial<Record<Valore, number>> = { 7: 0.35, 6: 0.18, 1: 0.12, 5: 0.05 };
/** Il livello 2 non ricorda le carte uscite: teme le scope un po' meno di quanto dovrebbe. */
const PRUDENZA_LIVELLO_2 = 0.6;
/** Una carta buona lasciata in tavola (es. un 7) rischia di finire all'avversario anche senza scopa. */
const PESO_CARTA_LASCIATA = 0.5;
const PRINCIPIANTE: Livello = 1;
const ESPERTO: Livello = 4;
const CON_MEMORIA: Livello = 3;
const SENZA_MEMORIA: Livello = 2;
const PROBABILITA_PRESA_A_CASO = 0.75;
const PROBABILITA_SCARTO_A_CASO = 0.6;
/** Il finale esatto si calcola quando in mano restano al massimo queste carte in tutto. */
const CARTE_PER_FINALE_ESATTO = 6;

export function valoreCarta(c: Carta): number {
  const denaro = c.seme === 'denari' ? PESO_DENARO : 0;
  const settebello = eSettebello(c) ? PESO_SETTEBELLO : 0;
  return PESO_CARTA + denaro + settebello + (PESO_PRIMIERA[c.valore] ?? 0);
}

function somma(carte: readonly Carta[]): number {
  return carte.reduce((s, c) => s + valoreCarta(c), 0);
}

function contiene(elenco: readonly Carta[], c: Carta): boolean {
  return elenco.some((x) => stessaCarta(x, c));
}

/** Tutte le mosse possibili: ogni carta con ogni presa (o nessuna, se non prende). */
export function tutteLeScelte(mano: readonly Carta[], tavolo: readonly Carta[]): Scelta[] {
  return mano.flatMap((carta) => {
    const prese = presePossibili(carta, tavolo);
    return prese.length === 0 ? [{ carta, presa: [] }] : prese.map((presa) => ({ carta, presa }));
  });
}

/** Tavola dopo una mossa. */
function tavolaDopo(tavolo: readonly Carta[], s: Scelta): Carta[] {
  return s.presa.length === 0 ? [...tavolo, s.carta] : tavolo.filter((c) => !contiene(s.presa, c));
}

/** Quanto guadagna subito chi fa la mossa (carte prese, più la scopa). */
function guadagno(tavolo: readonly Carta[], s: Scelta, ultima: boolean): number {
  if (s.presa.length === 0) return 0;
  const scopa = s.presa.length === tavolo.length && !ultima;
  return somma([s.carta, ...s.presa]) + (scopa ? PESO_SCOPA : 0);
}

/** Probabilità che chi ha `h` carte, pescate da `n` sconosciute, ne abbia almeno una delle `k` buone. */
function almenoUna(n: number, k: number, h: number): number {
  if (k === 0 || h === 0) return 0;
  if (n - k < h) return 1;
  // 1 - C(n-k, h) / C(n, h), calcolato come prodotto per non usare numeri enormi.
  const nessuna = Array.from({ length: h }, (_, i) => (n - k - i) / (n - i)).reduce((a, b) => a * b, 1);
  return 1 - nessuna;
}

/**
 * Rischio di una tavola: quanto può guadagnare l'avversario con la sua carta migliore,
 * pesato con la probabilità che l'abbia davvero.
 */
function rischio(tavolo: readonly Carta[], sconosciute: readonly Carta[], carteAvversario: number, ultimaDopo: boolean): number {
  if (tavolo.length === 0 || carteAvversario === 0) return 0;
  return Math.max(
    0,
    ...VALORI.map((valore) => {
      const buone = sconosciute.filter((c) => c.valore === valore).length;
      const p = almenoUna(sconosciute.length, buone, carteAvversario);
      if (p === 0) return 0;
      const prova: Carta = { seme: 'coppe', valore };
      const migliore = Math.max(0, ...presePossibili(prova, tavolo).map((presa) => guadagno(tavolo, { carta: prova, presa }, ultimaDopo) - PESO_CARTA));
      return p * migliore;
    }),
  );
}

/** Carte che il giocatore `g` non vede: in mano all'avversario o ancora nel mazzo. */
function sconosciutePer(p: PartitaScopa, g: number, ricorda: boolean): Carta[] {
  const note = [...p.mani[g]!, ...p.tavolo, ...(ricorda ? [...p.uscite, ...p.mucchi[0]!, ...p.mucchi[1]!] : [])];
  return creaMazzo().filter((c) => !contiene(note, c));
}

/** Punteggio di una mossa: guadagno subito meno quello che si regala all'avversario. */
function valuta(p: PartitaScopa, g: number, s: Scelta, prudenza: number, ricorda: boolean): number {
  const ultima = p.ultimaGiocata;
  const dopo = tavolaDopo(p.tavolo, s);
  const carteAvversario = p.mani[1 - g]!.length;
  const ultimaDopo = p.mazzo.length === 0 && carteAvversario + p.mani[g]!.length - 1 === 1;
  const lasciata = s.presa.length === 0 ? valoreCarta(s.carta) * prudenza * PESO_CARTA_LASCIATA : 0;
  return guadagno(p.tavolo, s, ultima) - prudenza * rischio(dopo, sconosciutePer(p, g, ricorda), carteAvversario, ultimaDopo) - lasciata;
}

function migliore(scelte: readonly Scelta[], punteggio: (s: Scelta) => number): Scelta {
  return scelte.reduce((a, b) => (punteggio(b) > punteggio(a) ? b : a));
}

/** Livello 1: se può prendere spesso prende a caso, altrimenti butta una carta qualsiasi o la meno preziosa. */
function principiante(p: PartitaScopa, g: number, rng: () => number): Scelta {
  const scelte = tutteLeScelte(p.mani[g]!, p.tavolo);
  const prese = scelte.filter((s) => s.presa.length > 0);
  const aCaso = (elenco: readonly Scelta[]): Scelta => elenco[Math.floor(rng() * elenco.length)]!;
  if (prese.length > 0) {
    return rng() < PROBABILITA_PRESA_A_CASO ? aCaso(prese) : migliore(prese, (s) => guadagno(p.tavolo, s, p.ultimaGiocata));
  }
  return rng() < PROBABILITA_SCARTO_A_CASO ? aCaso(scelte) : migliore(scelte, (s) => -valoreCarta(s.carta));
}

/**
 * Finale a carte note: tutte le mosse fino alla fine della mano. Restituisce quanto guadagna `g`
 * meno l'avversario, contando anche le carte che restano in tavola a chi ha preso per ultimo.
 */
function finale(mani: readonly Carta[][], tavolo: readonly Carta[], turno: number, ultimo: number | null, g: number): number {
  const mano = mani[turno]!;
  if (mano.length === 0) {
    const resto = ultimo === null ? 0 : somma(tavolo);
    return ultimo === g ? resto : -resto;
  }
  const ultima = mani[0]!.length + mani[1]!.length === 1;
  const valori = tutteLeScelte(mano, tavolo).map((s) => {
    const nuoveMani = mani.map((m, i) => (i === turno ? m.filter((c) => !stessaCarta(c, s.carta)) : m));
    const preso = s.presa.length > 0;
    const qui = guadagno(tavolo, s, ultima) * (turno === g ? 1 : -1);
    return qui + finale(nuoveMani, tavolaDopo(tavolo, s), 1 - turno, preso ? turno : ultimo, g);
  });
  return turno === g ? Math.max(...valori) : Math.min(...valori);
}

function finaleEsatto(p: PartitaScopa, g: number): Scelta | null {
  const carteInMano = p.mani[0]!.length + p.mani[1]!.length;
  if (p.mazzo.length > 0 || carteInMano > CARTE_PER_FINALE_ESATTO) return null;
  // A mazzo finito, chi ricorda tutto sa esattamente le carte dell'avversario.
  const manoAvversario = sconosciutePer(p, g, true);
  const mani = g === 0 ? [p.mani[0]!, manoAvversario] : [manoAvversario, p.mani[1]!];
  return migliore(tutteLeScelte(p.mani[g]!, p.tavolo), (s) => {
    const nuoveMani = mani.map((m, i) => (i === g ? m.filter((c) => !stessaCarta(c, s.carta)) : m));
    const qui = guadagno(p.tavolo, s, p.ultimaGiocata);
    return qui + finale(nuoveMani, tavolaDopo(p.tavolo, s), 1 - g, s.presa.length > 0 ? g : p.ultimoAPrendere, g);
  });
}

/** La mossa dell'IA (o il suggerimento per il giocatore, con il livello 4). */
export function sceltaIA(p: PartitaScopa, g: number, livello: Livello, rng: () => number = Math.random): Scelta {
  if (livello === PRINCIPIANTE) return principiante(p, g, rng);
  const esatta = livello === ESPERTO ? finaleEsatto(p, g) : null;
  if (esatta) return esatta;
  const ricorda = livello >= CON_MEMORIA;
  const prudenza = livello === SENZA_MEMORIA ? PRUDENZA_LIVELLO_2 : 1;
  return migliore(tutteLeScelte(p.mani[g]!, p.tavolo), (s) => valuta(p, g, s, prudenza, ricorda));
}
