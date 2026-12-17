/**
 * Una mano (smazzata) di Scopa a due giocatori: 3 carte a testa e 4 in tavola, poi si ridistribuisce
 * 3 carte a testa finché il mazzo non finisce. Le carte rimaste in tavola alla fine vanno a chi ha preso per ultimo.
 */
import { type Carta, creaMazzo, distribuisci, mischia, stessaCarta } from '@giochi/carte';
import { type Conteggio, conta, presePossibili, stessaPresa } from './scopa';

export const GIOCATORI = 2;
export const CARTE_IN_MANO = 3;
export const CARTE_IN_TAVOLA = 4;
/** Con tre o quattro Re in tavola all'inizio si rimescola: nessuno potrebbe fare scopa per molti giri. */
const RE_PER_RIMESCOLARE = 3;
const RE = 10;
/** Tentativi massimi di rimescolata (in pratica ne basta quasi sempre uno). */
const RIMESCOLATE_MASSIME = 50;

export interface Mossa {
  carta: Carta;
  /** Prese possibili con questa carta; vuoto = la carta resta in tavola. */
  prese: Carta[][];
}

export interface EsitoGiocata {
  giocatore: number;
  carta: Carta;
  /** Carte prese dalla tavola (vuoto se la carta è rimasta in tavola). */
  presa: Carta[];
  scopa: boolean;
  /** Nuove mani distribuite dopo questa giocata (per giocatore), oppure null. */
  distribuite: Carta[][] | null;
  /** Fine della mano: le carte rimaste in tavola sono andate a `rimasteA`. */
  fine: boolean;
  rimaste: Carta[];
  rimasteA: number | null;
}

/** Copia di tutto ciò che cambia durante la mano, per poter annullare una mossa. */
export interface Istantanea {
  mani: Carta[][];
  mazzo: Carta[];
  tavolo: Carta[];
  mucchi: Carta[][];
  scope: number[];
  carteScopa: Carta[][];
  uscite: Carta[];
  turno: number;
  ultimoAPrendere: number | null;
}

function rimpiazza<T>(destinazione: T[], sorgente: readonly T[]): void {
  destinazione.splice(0, destinazione.length, ...sorgente);
}

function togli(elenco: Carta[], carta: Carta): void {
  const i = elenco.findIndex((c) => stessaCarta(c, carta));
  if (i >= 0) elenco.splice(i, 1);
}

function troppiRe(tavolo: readonly Carta[]): boolean {
  return tavolo.filter((c) => c.valore === RE).length >= RE_PER_RIMESCOLARE;
}

const INIZIO_TAVOLA = GIOCATORI * CARTE_IN_MANO;

/** Mischia il mazzo; con tre o quattro Re tra le carte che andranno in tavola, rimescola. */
function mischiaSenzaTroppiRe(rng: () => number, tentativi = RIMESCOLATE_MASSIME): Carta[] {
  const mazzo = mischia(creaMazzo(), rng);
  const tavola = mazzo.slice(INIZIO_TAVOLA, INIZIO_TAVOLA + CARTE_IN_TAVOLA);
  return troppiRe(tavola) && tentativi > 1 ? mischiaSenzaTroppiRe(rng, tentativi - 1) : mazzo;
}

export class PartitaScopa {
  readonly mani: Carta[][];
  readonly mazzo: Carta[];
  readonly tavolo: Carta[];
  /** Carte prese da ciascuno. */
  readonly mucchi: Carta[][] = [[], []];
  readonly scope = [0, 0];
  /** Le carte con cui ciascuno ha fatto scopa: si mettono di traverso sul mucchio. */
  readonly carteScopa: Carta[][] = [[], []];
  /** Carte giocate finora (informazione pubblica: l'IA più brava se le ricorda). */
  readonly uscite: Carta[] = [];
  turno: number;
  ultimoAPrendere: number | null = null;
  /** Chi ha giocato per primo: dopo ogni distribuzione si riparte da lui. */
  private readonly primo: number;

  /**
   * `primo` gioca per primo (è l'avversario di chi fa le carte) e riceve la prima carta.
   * `mazzoPronto` serve alla mano guidata: le carte si distribuiscono in quell'ordine, senza mischiare.
   */
  constructor(rng: () => number = Math.random, primo = 0, mazzoPronto?: readonly Carta[]) {
    const mazzo = mazzoPronto ? [...mazzoPronto] : mischiaSenzaTroppiRe(rng);
    const [prima, seconda] = distribuisci(mazzo, GIOCATORI, CARTE_IN_MANO);
    this.mani = primo === 0 ? [prima!, seconda!] : [seconda!, prima!];
    this.tavolo = mazzo.splice(0, CARTE_IN_TAVOLA);
    this.mazzo = mazzo;
    this.turno = primo;
    this.primo = primo;
  }

  get finita(): boolean {
    return this.mani.every((m) => m.length === 0) && this.mazzo.length === 0;
  }

  /** Vero se la prossima carta è l'ultima della mano: con questa non si fa scopa. */
  get ultimaGiocata(): boolean {
    return this.mazzo.length === 0 && this.mani[0]!.length + this.mani[1]!.length === 1;
  }

  mosse(giocatore: number): Mossa[] {
    return this.mani[giocatore]!.map((carta) => ({ carta, prese: presePossibili(carta, this.tavolo) }));
  }

  /**
   * Gioca una carta. Se la carta può prendere, prendere è obbligatorio: con più prese possibili
   * bisogna dire quale (`presa`), con una sola si prende quella.
   */
  gioca(giocatore: number, carta: Carta, presa?: readonly Carta[]): EsitoGiocata {
    if (giocatore !== this.turno) throw new Error('Non è il tuo turno');
    const mano = this.mani[giocatore]!;
    if (!mano.some((c) => stessaCarta(c, carta))) throw new Error('Carta non in mano');
    const possibili = presePossibili(carta, this.tavolo);
    const scelta = this.scegliPresa(possibili, presa);
    const ultima = this.ultimaGiocata;

    togli(mano, carta);
    this.uscite.push(carta);
    let scopa = false;
    if (scelta.length === 0) {
      this.tavolo.push(carta);
    } else {
      scelta.forEach((c) => togli(this.tavolo, c));
      this.mucchi[giocatore]!.push(carta, ...scelta);
      this.ultimoAPrendere = giocatore;
      scopa = this.tavolo.length === 0 && !ultima;
      if (scopa) {
        this.scope[giocatore]! += 1;
        this.carteScopa[giocatore]!.push(carta);
      }
    }
    this.turno = 1 - giocatore;

    const esito: EsitoGiocata = { giocatore, carta, presa: scelta, scopa, distribuite: null, fine: false, rimaste: [], rimasteA: null };
    if (this.mani.some((m) => m.length > 0)) return esito;
    if (this.mazzo.length > 0) {
      const [prima, seconda] = distribuisci(this.mazzo, GIOCATORI, CARTE_IN_MANO);
      const nuove = this.primo === 0 ? [prima!, seconda!] : [seconda!, prima!];
      nuove.forEach((m, g) => this.mani[g]!.push(...m));
      this.turno = this.primo;
      return { ...esito, distribuite: nuove };
    }
    // Fine mano: la tavola va a chi ha preso per ultimo (non è scopa).
    const rimaste = [...this.tavolo];
    const a = this.ultimoAPrendere;
    if (a !== null) this.mucchi[a]!.push(...rimaste);
    this.tavolo.splice(0);
    return { ...esito, fine: true, rimaste, rimasteA: a };
  }

  private scegliPresa(possibili: Carta[][], presa?: readonly Carta[]): Carta[] {
    if (possibili.length === 0) {
      if (presa && presa.length > 0) throw new Error('Questa carta non prende niente');
      return [];
    }
    if (!presa || presa.length === 0) {
      if (possibili.length > 1) throw new Error('Bisogna scegliere quale presa fare');
      return possibili[0]!;
    }
    const trovata = possibili.find((p) => stessaPresa(p, presa));
    if (!trovata) throw new Error('Presa non valida');
    return trovata;
  }

  conteggio(): Conteggio {
    return conta([this.mucchi[0]!, this.mucchi[1]!], [this.scope[0]!, this.scope[1]!]);
  }

  istantanea(): Istantanea {
    return {
      mani: this.mani.map((m) => [...m]),
      mazzo: [...this.mazzo],
      tavolo: [...this.tavolo],
      mucchi: this.mucchi.map((m) => [...m]),
      scope: [...this.scope],
      carteScopa: this.carteScopa.map((m) => [...m]),
      uscite: [...this.uscite],
      turno: this.turno,
      ultimoAPrendere: this.ultimoAPrendere,
    };
  }

  ripristina(i: Istantanea): void {
    this.mani.forEach((m, g) => rimpiazza(m, i.mani[g]!));
    rimpiazza(this.mazzo, i.mazzo);
    rimpiazza(this.tavolo, i.tavolo);
    this.mucchi.forEach((m, g) => rimpiazza(m, i.mucchi[g]!));
    rimpiazza(this.scope, i.scope);
    this.carteScopa.forEach((m, g) => rimpiazza(m, i.carteScopa[g]!));
    rimpiazza(this.uscite, i.uscite);
    this.turno = i.turno;
    this.ultimoAPrendere = i.ultimoAPrendere;
  }
}
