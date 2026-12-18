/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione del tavolo (720×1280): dati grafici, non logica */
/** Impaginazione e tempi del tavolo: dove sta ogni cosa e quanto durano le animazioni. */
import { type Carta, SEMI } from '@giochi/carte';

export const IO = 0;
export const IA = 1;

// Dimensioni a schermo, in proporzione 5:8 come la grafica di @giochi/carte.
export const W_CARTA = 130; // carte sul tavolo
export const H_CARTA = 208;
export const W_MANO = 140; // la mia mano
export const H_MANO = 224;
export const W_AVV = 84; // mano dell'avversario
export const H_AVV = 134;
export const W_PICCOLA = 70; // mazzo e mucchi delle prese
export const H_PICCOLA = 112;

// Posizioni principali.
export const BARRA_Y = 62;
export const RITRATTO = { x: 84, y: 196, lato: 116 };
export const AVV = { x: 390, y: 205 };
export const AVV_RAGGIO = 700;
export const AVV_PASSO = 3;
export const FUMETTO = { x: 150, y: 318 };
export const PROMEMORIA_Y = 452;
export const TAVOLO_Y = 590;
export const TAVOLO_DX = 75;
export const TAVOLO_ROT = 6;
export const TURNO_Y = 812;
export const MANO_DAL_FONDO = 200;
export const MANO_RAGGIO = 850;
export const MANO_PASSO = 3.6;
export const MAZZO = { x: 92, y: 560 };
export const MUCCHIO: Record<number, { x: number; y: number }> = { [IO]: { x: 640, y: 830 }, [IA]: { x: 640, y: 390 } };
export const TAZZINA = { x: 640, y: 718 };
export const BICCHIERE = { x: 640, y: 610 };
export const AUDIO = { x: 662, y: 142 };
export const PAUSA = { x: 662, y: 214 };
export const AIUTO = { x: 70, y: 900 };
export const ANNULLA = { x: 70, y: 790 };
/** Aiuto e Annulla già usati in questa mano: il tasto resta visibile ma spento. */
export const ALFA_TASTO_SPENTO = 0.35;
/** Fumetto dei consigli: lascia liberi il mio mucchio a destra. */
export const CONSIGLIO = { x: 335, y: 800, larghezza: 540 };

export const SOLLEVA_GIOCABILE = 26; // le carte giocabili escono un po' dalla mano
export const SOLLEVA_SOPRA = 18; // e ancora di più sotto il puntatore, o se scelte col primo tocco
export const GRIGIO_NON_GIOCABILE = 0x9a9a9a;
export const OMBRA = { dx: 5, dy: 8, alfa: 0.3 };
export const ORO = 0xe5b53a;
export const VERDE_PRENDE = 0x3f9b4f;

// Tempi (ms).
export const T_GIOCATA = 260;
export const T_PAUSA_PRESA = 750;
export const T_RACCOLTA = 320;
export const T_PESCA = 300;
/** Quanto resta scoperta la carta pescata dall'avversario prima di girarsi. */
export const T_MOSTRA_PESCATA = 1300;
/** Durata del giro della carta (da scoperta a coperta). */
export const T_GIRA = 260;
/** Dove e quanto grande si mostra la carta pescata dall'avversario. */
export const MOSTRA_PESCATA = { x: 400, y: 560, w: 190, h: 304 };
export const T_TRA_PESCATE = 160;
export const T_DISTRIBUZIONE = 220;
export const T_TRA_CARTE_DISTRIBUITE = 45;
export const T_PENSA_IA = 650;
export const T_FUMETTO = 2200;
export const T_ACCUSI = 3200;
export const ACCUSI_Y = 640;
export const ACCUSI_LARGHEZZA = 560;
export const PROBABILITA_BATTUTA = 0.45; // non commenta ogni presa, sarebbe troppo
/** Il suggerimento è la mossa che farebbe il campione. */
export const LIVELLO_SUGGERIMENTI = 4;

const FRAZIONI = ['', '⅓', '⅔'];
export interface Punto {
  x: number;
  y: number;
  angolo?: number;
}

export function formattaTerzi(t: number): string {
  const interi = Math.floor(t / 3);
  const frazione = FRAZIONI[t % 3]!;
  return interi === 0 && frazione ? frazione : `${interi}${frazione}`;
}

/** Ordine di visualizzazione della mano: per seme, poi per valore. */
export function ordinaMano(mano: readonly Carta[]): Carta[] {
  return [...mano].sort((a, b) => SEMI.indexOf(a.seme) - SEMI.indexOf(b.seme) || a.valore - b.valore);
}
