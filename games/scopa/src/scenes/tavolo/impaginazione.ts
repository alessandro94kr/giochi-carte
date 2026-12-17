/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione del tavolo (720×1280): dati grafici, non logica */
/** Impaginazione e tempi del tavolo della Scopa: dove sta ogni cosa e quanto durano le animazioni. */
import { type Carta, SEMI } from '@giochi/carte';

export const IO = 0;
export const IA = 1;

// Dimensioni a schermo, in proporzione 5:8 come la grafica di @giochi/carte.
export const W_MANO = 150; // la mia mano: solo 3 carte, possono essere grandi
export const H_MANO = 240;
export const W_AVV = 84; // mano dell'avversario
export const H_AVV = 134;
export const W_PICCOLA = 70; // mazzo e mucchi delle prese
export const H_PICCOLA = 112;
export const PROPORZIONE = 1.6;

// Posizioni principali.
export const BARRA_Y = 62;
export const RITRATTO = { x: 84, y: 196, lato: 116 };
export const AVV = { x: 380, y: 190 };
export const AVV_RAGGIO = 700;
export const AVV_PASSO = 5;
export const FUMETTO = { x: 150, y: 318 };
export const MAZZO = { x: 80, y: 440 };
export const MUCCHIO: Record<number, { x: number; y: number }> = { [IA]: { x: 648, y: 330 }, [IO]: { x: 648, y: 890 } };
export const TAZZINA = { x: 652, y: 700 };
export const BICCHIERE = { x: 652, y: 560 };
export const AUDIO = { x: 662, y: 142 };
export const PAUSA = { x: 662, y: 214 };
export const AIUTO = { x: 62, y: 870 };
export const ANNULLA = { x: 62, y: 760 };
export const TURNO_Y = 868;
export const ANTEPRIMA_Y = 868;
export const MANO_DAL_FONDO = 190;
export const MANO_RAGGIO = 900;
export const MANO_PASSO = 11;
/** Aiuto e Annulla già usati in questa mano: il tasto resta visibile ma spento. */
export const ALFA_TASTO_SPENTO = 0.35;
/** Fumetto dei consigli, sopra la mano. */
export const CONSIGLIO = { x: 360, y: 860, larghezza: 560 };

/** Zona della tovaglia dove stanno le carte in tavola. */
const TAVOLA = { sinistra: 122, destra: 598, alto: 392, basso: 832 };
const SPAZIO = 12;
const W_TAVOLA_MASSIMA = 112;

export const SOLLEVA_SOPRA = 22; // carta sotto il puntatore o scelta col primo tocco
export const OMBRA = { dx: 5, dy: 8, alfa: 0.3 };
export const ORO = 0xe5b53a;
export const VERDE_PRENDE = 0x3f9b4f;

// Tempi (ms).
export const T_GIOCATA = 320;
export const T_MOSTRA_PRESA = 650;
export const T_RACCOLTA = 380;
export const T_DISTRIBUZIONE = 240;
export const T_TRA_CARTE_DISTRIBUITE = 70;
export const T_PENSA_IA = 750;
export const T_FUMETTO = 2200;
export const T_SCOPA = 1400;
export const PROBABILITA_BATTUTA = 0.35; // non commenta ogni presa, sarebbe troppo
/** Il suggerimento è la mossa che farebbe il campione. */
export const LIVELLO_SUGGERIMENTI = 4;

export interface Punto {
  x: number;
  y: number;
  angolo?: number;
}

export interface PostoTavola extends Punto {
  w: number;
  h: number;
}

/**
 * Posti delle carte in tavola: righe da 4 finché ci stanno, poi più colonne e carte più piccole.
 * Ogni carta è un po' storta, come appoggiata a mano (sempre uguale per lo stesso posto).
 */
export function postiTavola(n: number): PostoTavola[] {
  const larghezza = TAVOLA.destra - TAVOLA.sinistra;
  const altezza = TAVOLA.basso - TAVOLA.alto;
  const prova = (colonne: number): { colonne: number; w: number; h: number; righe: number } => {
    const w = Math.min(W_TAVOLA_MASSIMA, (larghezza - (colonne - 1) * SPAZIO) / colonne);
    const h = w * PROPORZIONE;
    return { colonne, w, h, righe: Math.ceil(n / colonne) };
  };
  const scelta = [4, 5, 6, 7, 8].map(prova).find((p) => p.righe * p.h + (p.righe - 1) * SPAZIO <= altezza) ?? prova(8);
  const { colonne, w, h, righe } = scelta;
  const alto = TAVOLA.alto + (altezza - (righe * h + (righe - 1) * SPAZIO)) / 2;
  return Array.from({ length: n }, (_, i) => {
    const riga = Math.floor(i / colonne);
    const inRiga = Math.min(colonne, n - riga * colonne);
    const larghezzaRiga = inRiga * w + (inRiga - 1) * SPAZIO;
    const x = (TAVOLA.sinistra + TAVOLA.destra) / 2 - larghezzaRiga / 2 + (i % colonne) * (w + SPAZIO) + w / 2;
    const y = alto + riga * (h + SPAZIO) + h / 2;
    return { x, y, w, h, angolo: ((i * 37) % 7) - 3 };
  });
}

/** Ordine di visualizzazione della mano: per valore, poi per seme. */
export function ordinaMano(mano: readonly Carta[]): Carta[] {
  return [...mano].sort((a, b) => a.valore - b.valore || SEMI.indexOf(a.seme) - SEMI.indexOf(b.seme));
}
