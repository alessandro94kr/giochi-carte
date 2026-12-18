import { type Carta, type Seme, creaMazzo, distribuisci, mischia, stessaCarta } from '@giochi/carte';
import { type Accuso, puntiAccusi, trovaAccusi } from './accusi';
import { TERZI_ULTIMA_PRESA, carteGiocabili, puntiDaTerzi, terzi, vincitorePresa } from './tressette';

const GIOCATORI = 2;
const CARTE_IN_MANO = 10;

/**
 * Tressette a due giocatori (con pesca): 10 carte a testa, dopo ogni presa
 * chi ha preso pesca per primo, poi l'altro, finché il mazzo non finisce.
 * Come da regola, la carta pescata si mostra all'avversario: per questo la partita
 * tiene traccia delle carte "scoperte" in mano a ciascuno, che l'altro conosce.
 */
export interface Giocata {
  giocatore: number;
  carta: Carta;
}

export interface Pescata {
  giocatore: number;
  carta: Carta;
}

export interface EsitoGiocata {
  /** Chi ha preso, se con questa carta la presa si è chiusa. */
  presaDi: number | null;
  /** Terzi guadagnati con la presa (ultima presa compresa). */
  terziPresa: number;
  /** Carte pescate dopo la presa, nell'ordine (prima chi ha preso). */
  pescate: Pescata[];
}

/** Copia di tutto ciò che cambia durante la smazzata, per poter annullare una mossa. */
export interface Istantanea {
  mani: Carta[][];
  mazzo: Carta[];
  terziPresi: number[];
  carteVinte: number[];
  uscite: Carta[];
  scoperte: Carta[][];
  semiMancanti: Seme[][];
  tavolo: Giocata[];
  turno: number;
  ultimaPresaDi: number | null;
}

/** Sostituisce il contenuto di un array senza cambiarne l'identità (i campi sono readonly). */
function rimpiazza<T>(destinazione: T[], sorgente: readonly T[]): void {
  destinazione.splice(0, destinazione.length, ...sorgente);
}

export class PartitaDue {
  readonly mani: Carta[][];
  readonly mazzo: Carta[];
  readonly terziPresi = [0, 0];
  /** Carte raccolte da ciascun giocatore (per disegnare i mucchi delle prese). */
  readonly carteVinte = [0, 0];
  /** Tutte le carte già giocate, nell'ordine: è l'informazione pubblica della smazzata. */
  readonly uscite: Carta[] = [];
  /** Per ciascun giocatore, le carte in mano che l'avversario ha visto pescare. */
  readonly scoperte: Carta[][] = [[], []];
  /** Semi a cui un giocatore non ha risposto (quindi non li ha), finché non ne pesca uno. */
  readonly semiMancanti: Set<Seme>[] = [new Set(), new Set()];
  /** Accusi dichiarati con le carte di partenza (vuoti se la variante è spenta). */
  readonly accusi: Accuso[][];
  tavolo: Giocata[] = [];
  turno = 0;
  ultimaPresaDi: number | null = null;

  constructor(rng: () => number = Math.random, primo = 0, conAccusi = false) {
    this.mazzo = mischia(creaMazzo(), rng);
    this.mani = distribuisci(this.mazzo, GIOCATORI, CARTE_IN_MANO);
    this.turno = primo;
    this.accusi = this.mani.map((m) => (conAccusi ? trovaAccusi(m) : []));
  }

  get finita(): boolean {
    return this.mani.every((m) => m.length === 0) && this.tavolo.length === 0;
  }

  giocabili(giocatore: number): Carta[] {
    const uscita = this.tavolo[0]?.carta.seme ?? null;
    return carteGiocabili(this.mani[giocatore]!, uscita);
  }

  /** Gioca una carta. Se la presa si completa la assegna, fa pescare e lo dice nell'esito. */
  gioca(giocatore: number, carta: Carta): EsitoGiocata {
    if (giocatore !== this.turno) throw new Error('Non è il tuo turno');
    if (!this.giocabili(giocatore).some((c) => stessaCarta(c, carta))) throw new Error('Carta non giocabile');
    const mano = this.mani[giocatore]!;
    mano.splice(mano.findIndex((c) => stessaCarta(c, carta)), 1);
    togli(this.scoperte[giocatore]!, carta);
    const uscita = this.tavolo[0]?.carta;
    if (uscita && carta.seme !== uscita.seme) this.semiMancanti[giocatore]!.add(uscita.seme);
    this.tavolo.push({ giocatore, carta });
    this.uscite.push(carta);

    if (this.tavolo.length < GIOCATORI) {
      this.turno = 1 - giocatore;
      return { presaDi: null, terziPresa: 0, pescate: [] };
    }

    const vince = this.tavolo[vincitorePresa(this.tavolo.map((g) => g.carta))]!.giocatore;
    let terziPresa = this.tavolo.reduce((s, g) => s + terzi(g.carta), 0);
    this.carteVinte[vince]! += this.tavolo.length;
    this.tavolo = [];
    this.turno = vince;
    this.ultimaPresaDi = vince;

    const pescate: Pescata[] = [];
    if (this.mazzo.length >= GIOCATORI) {
      [vince, 1 - vince].forEach((g) => {
        const c = this.mazzo.shift()!;
        this.mani[g]!.push(c);
        this.scoperte[g]!.push(c);
        this.semiMancanti[g]!.delete(c.seme);
        pescate.push({ giocatore: g, carta: c });
      });
    }
    if (this.mani.every((m) => m.length === 0)) terziPresa += TERZI_ULTIMA_PRESA;
    this.terziPresi[vince]! += terziPresa;
    return { presaDi: vince, terziPresa, pescate };
  }

  /** Fotografia dello stato attuale; le carte sono oggetti immutabili, basta copiare gli elenchi. */
  istantanea(): Istantanea {
    return {
      mani: this.mani.map((m) => [...m]),
      mazzo: [...this.mazzo],
      terziPresi: [...this.terziPresi],
      carteVinte: [...this.carteVinte],
      uscite: [...this.uscite],
      scoperte: this.scoperte.map((m) => [...m]),
      semiMancanti: this.semiMancanti.map((x) => [...x]),
      tavolo: this.tavolo.map((g) => ({ ...g })),
      turno: this.turno,
      ultimaPresaDi: this.ultimaPresaDi,
    };
  }

  /** Torna allo stato di un'istantanea presa prima (per il tasto "Annulla"). */
  ripristina(i: Istantanea): void {
    this.mani.forEach((m, g) => rimpiazza(m, i.mani[g]!));
    rimpiazza(this.mazzo, i.mazzo);
    rimpiazza(this.terziPresi, i.terziPresi);
    rimpiazza(this.carteVinte, i.carteVinte);
    rimpiazza(this.uscite, i.uscite);
    this.scoperte.forEach((m, g) => rimpiazza(m, i.scoperte[g]!));
    this.semiMancanti.forEach((x, g) => {
      x.clear();
      i.semiMancanti[g]!.forEach((seme) => x.add(seme));
    });
    this.tavolo = i.tavolo.map((g) => ({ ...g }));
    this.turno = i.turno;
    this.ultimaPresaDi = i.ultimaPresaDi;
  }

  /** Punti della smazzata: prese (in punti interi) più gli eventuali accusi. */
  punteggio(): [number, number] {
    const punti = (g: number): number => puntiDaTerzi(this.terziPresi[g]!) + puntiAccusi(this.accusi[g]!);
    return [punti(0), punti(1)];
  }
}

function togli(elenco: Carta[], carta: Carta): void {
  const i = elenco.findIndex((c) => stessaCarta(c, carta));
  if (i >= 0) elenco.splice(i, 1);
}
