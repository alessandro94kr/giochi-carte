import { type Carta, creaMazzo, distribuisci, mischia, stessaCarta } from '@giochi/carte';
import { TERZI_ULTIMA_PRESA, carteGiocabili, puntiDaTerzi, terzi, vincitorePresa } from './tressette';

/**
 * Tressette a due giocatori (con pesca): 10 carte a testa, dopo ogni presa
 * chi ha preso pesca per primo, poi l'altro, finché il mazzo non finisce.
 */
export interface Giocata {
  giocatore: number;
  carta: Carta;
}

export class PartitaDue {
  readonly mani: Carta[][];
  readonly mazzo: Carta[];
  readonly terziPresi = [0, 0];
  tavolo: Giocata[] = [];
  turno = 0;
  ultimaPresaDi: number | null = null;

  constructor(rng: () => number = Math.random, primo = 0) {
    this.mazzo = mischia(creaMazzo(), rng);
    this.mani = distribuisci(this.mazzo, 2, 10);
    this.turno = primo;
  }

  get finita(): boolean {
    return this.mani.every((m) => m.length === 0) && this.tavolo.length === 0;
  }

  giocabili(giocatore: number): Carta[] {
    const uscita = this.tavolo[0]?.carta.seme ?? null;
    return carteGiocabili(this.mani[giocatore]!, uscita);
  }

  /** Gioca una carta. Se la presa si completa, la assegna e restituisce l'indice di chi ha preso. */
  gioca(giocatore: number, carta: Carta): { presaDi: number | null } {
    if (giocatore !== this.turno) throw new Error('Non è il tuo turno');
    if (!this.giocabili(giocatore).some((c) => stessaCarta(c, carta))) throw new Error('Carta non giocabile');
    const mano = this.mani[giocatore]!;
    mano.splice(mano.findIndex((c) => stessaCarta(c, carta)), 1);
    this.tavolo.push({ giocatore, carta });

    if (this.tavolo.length < 2) {
      this.turno = 1 - giocatore;
      return { presaDi: null };
    }

    const vince = this.tavolo[vincitorePresa(this.tavolo.map((g) => g.carta))]!.giocatore;
    this.terziPresi[vince]! += this.tavolo.reduce((s, g) => s + terzi(g.carta), 0);
    this.tavolo = [];
    this.turno = vince;
    this.ultimaPresaDi = vince;

    if (this.mazzo.length >= 2) {
      this.mani[vince]!.push(this.mazzo.shift()!);
      this.mani[1 - vince]!.push(this.mazzo.shift()!);
    }
    if (this.mani.every((m) => m.length === 0)) this.terziPresi[vince]! += TERZI_ULTIMA_PRESA;
    return { presaDi: vince };
  }

  punteggio(): [number, number] {
    return [puntiDaTerzi(this.terziPresi[0]!), puntiDaTerzi(this.terziPresi[1]!)];
  }
}
