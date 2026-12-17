/**
 * Disposizione delle carte "a ventaglio", come tenute in mano.
 * Calcolo puro (nessun motore grafico): ogni gioco lo usa con le proprie dimensioni.
 */

export interface PosizioneCarta {
  readonly x: number;
  readonly y: number;
  /** Rotazione della carta in gradi (positiva = oraria). */
  readonly angolo: number;
}

export interface OpzioniVentaglio {
  /** Centro orizzontale del ventaglio. */
  readonly cx: number;
  /** Altezza a cui sta la carta centrale. */
  readonly cy: number;
  /** Raggio dell'arco: più è grande, più il ventaglio è piatto. */
  readonly raggio: number;
  /** Apertura tra una carta e la successiva, in gradi. */
  readonly passo: number;
  /** true per un ventaglio capovolto (la mano dell'avversario, in alto). */
  readonly capovolto?: boolean;
}

const MEZZO_GIRO_GRADI = 180;
const GRADI_PER_RADIANTE = MEZZO_GIRO_GRADI / Math.PI;
const META = 2;

/** Posizioni di `n` carte sull'arco, da sinistra a destra. */
export function ventaglio(n: number, { cx, cy, raggio, passo, capovolto = false }: OpzioniVentaglio): PosizioneCarta[] {
  const verso = capovolto ? -1 : 1;
  return Array.from({ length: n }, (_, i) => {
    const gradi = (i - (n - 1) / META) * passo;
    const rad = gradi / GRADI_PER_RADIANTE;
    return {
      x: cx + raggio * Math.sin(rad),
      // Le carte ai lati scendono (o salgono, se capovolto) seguendo l'arco.
      y: cy + verso * raggio * (1 - Math.cos(rad)),
      angolo: verso * gradi,
    };
  });
}
