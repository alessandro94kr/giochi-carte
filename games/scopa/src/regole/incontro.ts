/**
 * Incontro a più smazzate: si gioca finché qualcuno arriva all'obiettivo (11 punti).
 * Se a fine smazzata entrambi lo superano vince chi ha di più; in parità si gioca un'altra smazzata.
 */

export const OBIETTIVO_PREDEFINITO = 11;

export class Incontro {
  readonly totali: [number, number] = [0, 0];
  smazzate = 0;

  constructor(readonly obiettivo = OBIETTIVO_PREDEFINITO) {}

  /** Riprende una partita salvata tra una mano e l'altra. */
  static ripristina(obiettivo: number, totali: readonly [number, number], smazzate: number): Incontro {
    const i = new Incontro(obiettivo);
    i.totali[0] = totali[0];
    i.totali[1] = totali[1];
    i.smazzate = smazzate;
    return i;
  }

  /** Chi apre la prossima smazzata: si alterna, a partire dal giocatore 0. */
  get primo(): number {
    return this.smazzate % this.totali.length;
  }

  registraSmazzata([a, b]: readonly [number, number]): void {
    this.totali[0] += a;
    this.totali[1] += b;
    this.smazzate += 1;
  }

  /** Indice del vincitore dell'incontro, oppure null se si continua. */
  get vincitore(): number | null {
    const [a, b] = this.totali;
    const arrivato = a >= this.obiettivo || b >= this.obiettivo;
    if (!arrivato || a === b) return null;
    return a > b ? 0 : 1;
  }
}
