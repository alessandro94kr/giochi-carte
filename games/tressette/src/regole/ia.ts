import { type Carta, creaMazzo, idCarta, stessaCarta } from '@giochi/carte';
import { type PartitaDue } from './partita';
import { TERZI_ULTIMA_PRESA, carteGiocabili, forza, terzi, vincitorePresa } from './tressette';

/**
 * Livelli dell'IA:
 * 1 = principiante: gioca la carta più debole, prende col minimo e ogni tanto sbaglia;
 * 2 = ricorda le carte uscite e valuta ogni carta (punti in gioco, carte "padrone", 3 e 2 da tenere per l'asso);
 * 3 = in più sfrutta le carte che l'avversario ha pescato (e mostrato) e i semi che gli mancano;
 * 4 = in più, a mazzo finito, calcola il finale esatto.
 */
export type Livello = 1 | 2 | 3 | 4;

const PROBABILITA_SVISTA = 0.3;
/** Il calcolo esatto del finale parte quando restano al massimo queste carte in mano. */
const CARTE_PER_CALCOLO_ESATTO = 6;
/** Pesi della valutazione (in terzi di punto). */
const PESO_FORZA = 0.05;
const BONUS_PRESA_SICURA = 0.5;
const VALORE_CARTA_PADRONA = 1;
const VALORE_CASSETTO = 1.5;
const BONUS_MANO = 0.2;
/** Livelli da cui l'IA usa le informazioni sulle carte mostrate e il calcolo esatto. */
const LIVELLO_ATTENTO: Livello = 3;
const LIVELLO_ESPERTO: Livello = 4;
const META = 2;
const CARTE_DA_CASSETTO = new Set([2, 3]);

interface Vista {
  /** Carte che non ho in mano e che non sono ancora uscite. */
  readonly nonViste: Carta[];
  /** Tra queste, quelle che l'avversario può avere in mano. */
  readonly possibiliAvversario: Carta[];
}

export function sceltaIA(p: PartitaDue, io: number, livello: Livello = 1, rng: () => number = Math.random): Carta {
  const opzioni = p.giocabili(io);
  if (opzioni.length === 1) return opzioni[0]!;
  if (livello === 1) return sceltaPrincipiante(p, opzioni, rng);
  if (livello === LIVELLO_ESPERTO && p.mazzo.length === 0 && p.mani[io]!.length <= CARTE_PER_CALCOLO_ESATTO) return sceltaEsatta(p, io);
  const vista = vistaDi(p, io, livello >= LIVELLO_ATTENTO);
  return p.tavolo.length === 0 ? sceltaUscita(p, io, opzioni, vista, livello) : sceltaRisposta(p, io, opzioni, vista, livello);
}

/** La carta più debole; se risponde a una carta che vale, prova a prenderla col minimo. */
function sceltaPrincipiante(p: PartitaDue, opzioni: Carta[], rng: () => number): Carta {
  if (rng() < PROBABILITA_SVISTA) return opzioni[Math.floor(rng() * opzioni.length)]!;
  const piuDebole = (cs: Carta[]): Carta => [...cs].sort((a, b) => terzi(a) - terzi(b) || forza(a) - forza(b))[0]!;
  const uscita = p.tavolo[0]?.carta;
  if (!uscita) return piuDebole(opzioni);
  const prendenti = opzioni.filter((c) => c.seme === uscita.seme && forza(c) > forza(uscita));
  if (prendenti.length > 0 && terzi(uscita) > 0) return [...prendenti].sort((a, b) => forza(a) - forza(b))[0]!;
  return piuDebole(opzioni);
}

function vistaDi(p: PartitaDue, io: number, attenta: boolean): Vista {
  const viste = [...p.mani[io]!, ...p.uscite];
  const nonViste = creaMazzo().filter((c) => !viste.some((v) => stessaCarta(v, c)));
  // A mazzo finito le carte non viste sono esattamente la mano dell'avversario.
  if (!attenta || p.mazzo.length === 0) return { nonViste, possibiliAvversario: nonViste };
  const avv = 1 - io;
  const note = p.scoperte[avv]!;
  const mancanti = p.semiMancanti[avv]!;
  const possibiliAvversario = nonViste.filter((c) => note.some((n) => stessaCarta(n, c)) || !mancanti.has(c.seme));
  return { nonViste, possibiliAvversario };
}

/** Nessuna carta che l'avversario può avere batte questa: se la gioco io per primo, prendo. */
function padrona(c: Carta, possibili: readonly Carta[]): boolean {
  return !possibili.some((x) => x.seme === c.seme && forza(x) > forza(c));
}

/** Un 3 o un 2 vale di più finché l'asso del suo seme è in giro: può catturarlo. */
function cassetto(c: Carta, nonViste: readonly Carta[]): number {
  const assoInGiro = nonViste.some((x) => x.seme === c.seme && x.valore === 1);
  return CARTE_DA_CASSETTO.has(c.valore) && assoInGiro ? VALORE_CASSETTO : 0;
}

function ultimaPresa(p: PartitaDue, io: number): boolean {
  return p.mazzo.length === 0 && p.mani[io]!.length === 1;
}

function sceltaUscita(p: PartitaDue, io: number, opzioni: Carta[], vista: Vista, livello: Livello): Carta {
  const bonusMano = livello >= LIVELLO_ATTENTO ? BONUS_MANO : 0;
  return migliore(opzioni, (c) => {
    if (padrona(c, vista.possibiliAvversario)) {
      const finale = ultimaPresa(p, io) ? TERZI_ULTIMA_PRESA : 0;
      return terzi(c) + finale + BONUS_PRESA_SICURA + bonusMano - cassetto(c, vista.nonViste) / META;
    }
    // L'avversario può prendere: meglio uscire con una carta liscia e bassa.
    return -terzi(c) - forza(c) * PESO_FORZA - cassetto(c, vista.nonViste);
  });
}

function sceltaRisposta(p: PartitaDue, io: number, opzioni: Carta[], vista: Vista, livello: Livello): Carta {
  const uscita = p.tavolo[0]!.carta;
  const finale = ultimaPresa(p, io) ? TERZI_ULTIMA_PRESA : 0;
  const bonusMano = livello >= LIVELLO_ATTENTO ? BONUS_MANO : 0;
  return migliore(opzioni, (c) => {
    const prende = c.seme === uscita.seme && forza(c) > forza(uscita);
    const punti = terzi(uscita) + terzi(c) + finale;
    const costo = forza(c) * PESO_FORZA + cassetto(c, vista.nonViste);
    if (prende) return punti + bonusMano - costo;
    const sprecoPadrona = padrona(c, vista.nonViste) && c.seme !== uscita.seme ? VALORE_CARTA_PADRONA : 0;
    return -punti - costo - sprecoPadrona;
  });
}

function migliore(opzioni: readonly Carta[], valuta: (c: Carta) => number): Carta {
  // A parità resta la prima carta: la scelta è deterministica.
  return opzioni
    .map((carta) => ({ carta, v: valuta(carta) }))
    .reduce((a, b) => (b.v > a.v ? b : a)).carta;
}

/* ------------------------------------------------------------------ */
/* Finale esatto: a mazzo finito le mani sono note, si cerca la mossa   */
/* migliore con il minimax (con memoria delle posizioni già viste).     */
/* ------------------------------------------------------------------ */

interface Posizione {
  readonly mani: readonly (readonly Carta[])[];
  readonly tavolo: readonly { giocatore: number; carta: Carta }[];
  readonly turno: number;
}

function sceltaEsatta(p: PartitaDue, io: number): Carta {
  const memo = new Map<string, number>();
  const radice: Posizione = { mani: p.mani.map((m) => [...m]), tavolo: [...p.tavolo], turno: io };
  return migliore(p.giocabili(io), (c) => valoreDopo(radice, c, io, memo));
}

/** Terzi che `io` guadagna più dell'avversario da qui alla fine, giocando entrambi al meglio. */
function valore(pos: Posizione, io: number, memo: Map<string, number>): number {
  if (pos.mani.every((m) => m.length === 0)) return 0;
  const chiave = chiavePosizione(pos);
  const noto = memo.get(chiave);
  if (noto !== undefined) return noto;
  const opzioni = carteGiocabili(pos.mani[pos.turno]!, pos.tavolo[0]?.carta.seme ?? null);
  const valori = opzioni.map((c) => valoreDopo(pos, c, io, memo));
  const v = pos.turno === io ? Math.max(...valori) : Math.min(...valori);
  memo.set(chiave, v);
  return v;
}

function valoreDopo(pos: Posizione, c: Carta, io: number, memo: Map<string, number>): number {
  const chi = pos.turno;
  const mani = pos.mani.map((m, g) => (g === chi ? m.filter((x) => !stessaCarta(x, c)) : m));
  if (pos.tavolo.length === 0) return valore({ mani, tavolo: [{ giocatore: chi, carta: c }], turno: 1 - chi }, io, memo);
  const presa = [pos.tavolo[0]!, { giocatore: chi, carta: c }];
  const vince = presa[vincitorePresa(presa.map((g) => g.carta))]!.giocatore;
  const finale = mani.every((m) => m.length === 0) ? TERZI_ULTIMA_PRESA : 0;
  const punti = presa.reduce((s, g) => s + terzi(g.carta), 0) + finale;
  return (vince === io ? punti : -punti) + valore({ mani, tavolo: [], turno: vince }, io, memo);
}

function chiavePosizione(pos: Posizione): string {
  const mani = pos.mani.map((m) => m.map(idCarta).sort().join(',')).join('|');
  return `${mani}|${pos.tavolo.map((g) => idCarta(g.carta)).join(',')}|${pos.turno}`;
}
