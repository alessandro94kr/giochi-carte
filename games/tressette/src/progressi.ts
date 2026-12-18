/**
 * Progressi del giocatore: avversari sbloccati, statistiche, sfida del giorno, partita in corso.
 * Logica pura su un archivio con l'interfaccia di localStorage (su CrazyGames il modulo Data dell'SDK),
 * così si può testare senza browser.
 */
import { type Lingua } from '@giochi/carte';
import { type Archivio } from '@giochi/crazygames';
import { SCELTE_INIZIALI, type Scelte, sbloccaOggetti } from './collezione';

/** Partita corta, normale e lunga. */
const PARTITA_CORTA = 11;
const PARTITA_NORMALE = 21;
const PARTITA_LUNGA = 31;
export const OBIETTIVI = [PARTITA_CORTA, PARTITA_NORMALE, PARTITA_LUNGA] as const;
export type Obiettivo = (typeof OBIETTIVI)[number];

export interface Record {
  vinte: number;
  perse: number;
}

export interface PartitaSalvata {
  avversario: string;
  obiettivo: number;
  totali: [number, number];
  smazzate: number;
}

export interface Progressi {
  versione: 1;
  /** Quanti avversari sono sbloccati (almeno 1). */
  sbloccati: number;
  record: { [idAvversario: string]: Record };
  serie: number;
  serieMigliore: number;
  obiettivo: Obiettivo;
  aiuti: boolean;
  /** Variante con accusi (napoletana, tris e poker di assi, 2 e 3). */
  accusi: boolean;
  /** Lingua scelta nel menu; null = quella del browser. */
  lingua: Lingua | null;
  tutorialVisto: boolean;
  /** Suggerimenti di gioco già mostrati (si vedono una volta sola). */
  consigliVisti: string[];
  sfida: { giorno: string; migliore: number | null; giorniDiFila: number; ultimoGiorno: string | null };
  inCorso: PartitaSalvata | null;
  /** Oggetti sbloccati giocando (tovaglie, dorsi, cose sul tavolo); quelli iniziali non ci sono. */
  collezione: string[];
  scelte: Scelte;
  /** C'è qualcosa di nuovo nella collezione che il giocatore non ha ancora visto. */
  novitaCollezione: boolean;
}

const CHIAVE = 'tressette:progressi';
/** Si parte con la partita corta: chi non conosce il gioco finisce in pochi minuti. */
const OBIETTIVO_PREDEFINITO: Obiettivo = PARTITA_CORTA;
/** Hash FNV-1a a 32 bit, per ricavare il seme dalla data. */
const FNV_BASE = 2166136261;
const FNV_PRIMO = 16777619;
const CIFRE_DATA = 2;
const MS_AL_GIORNO = 86_400_000;

export function progressiIniziali(): Progressi {
  return {
    versione: 1,
    sbloccati: 1,
    record: {},
    serie: 0,
    serieMigliore: 0,
    obiettivo: OBIETTIVO_PREDEFINITO,
    aiuti: true,
    accusi: false,
    lingua: null,
    tutorialVisto: false,
    consigliVisti: [],
    sfida: { giorno: '', migliore: null, giorniDiFila: 0, ultimoGiorno: null },
    inCorso: null,
    collezione: [],
    scelte: { ...SCELTE_INIZIALI },
    novitaCollezione: false,
  };
}

export function leggiProgressi(archivio: Archivio): Progressi {
  try {
    const testo = archivio.getItem(CHIAVE);
    if (!testo) return progressiIniziali();
    // Unione con i valori iniziali: i salvataggi vecchi ricevono i campi nuovi
    // (e gli oggetti che si erano già guadagnati prima che esistesse la collezione).
    const letti = JSON.parse(testo) as Partial<Progressi>;
    const iniziali = progressiIniziali();
    return sbloccaOggetti({ ...iniziali, ...letti, scelte: { ...iniziali.scelte, ...letti.scelte } });
  } catch {
    return progressiIniziali();
  }
}

export function salvaProgressi(archivio: Archivio, p: Progressi): void {
  try {
    archivio.setItem(CHIAVE, JSON.stringify(p));
  } catch {
    // archivio pieno o disattivato: si continua a giocare senza salvare
  }
}

export function recordContro(p: Progressi, id: string): Record {
  return p.record[id] ?? { vinte: 0, perse: 0 };
}

/** Registra la fine di una partita: record, serie di vittorie e sblocco del prossimo avversario. */
export function registraPartita(p: Progressi, indiceAvversario: number, id: string, vinta: boolean, totaleAvversari: number): Progressi {
  const r = recordContro(p, id);
  const serie = vinta ? p.serie + 1 : 0;
  const sbloccaProssimo = vinta && indiceAvversario + 1 === p.sbloccati && p.sbloccati < totaleAvversari;
  return sbloccaOggetti({
    ...p,
    record: { ...p.record, [id]: vinta ? { ...r, vinte: r.vinte + 1 } : { ...r, perse: r.perse + 1 } },
    serie,
    serieMigliore: Math.max(p.serieMigliore, serie),
    sbloccati: sbloccaProssimo ? p.sbloccati + 1 : p.sbloccati,
    inCorso: null,
  });
}

/** Data locale in formato AAAA-MM-GG: stessa sfida per tutti nello stesso giorno. */
export function giornoDi(data: Date): string {
  const due = (n: number): string => String(n).padStart(CIFRE_DATA, '0');
  return `${data.getFullYear()}-${due(data.getMonth() + 1)}-${due(data.getDate())}`;
}

/** Seme numerico ricavato dal giorno, per mischiare il mazzo della sfida. */
export function semeDelGiorno(giorno: string): number {
  return [...giorno].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), FNV_PRIMO) >>> 0, FNV_BASE);
}

function giornoPrima(giorno: string): string {
  return giornoDi(new Date(new Date(`${giorno}T12:00:00`).getTime() - MS_AL_GIORNO));
}

/** Stesso giorno: invariato; giorno dopo: +1; altrimenti si riparte da 1. */
function contaGiorniDiFila(finora: number, ultimo: string | null, giorno: string): number {
  if (ultimo === giorno) return finora;
  return ultimo === giornoPrima(giorno) ? finora + 1 : 1;
}

/** Registra il risultato della sfida del giorno: miglior punteggio e giorni di fila. */
export function registraSfida(p: Progressi, giorno: string, punti: number): Progressi {
  const stessoGiorno = p.sfida.giorno === giorno;
  const migliore = stessoGiorno && p.sfida.migliore !== null ? Math.max(p.sfida.migliore, punti) : punti;
  const giorniDiFila = contaGiorniDiFila(p.sfida.giorniDiFila, p.sfida.ultimoGiorno, giorno);
  return sbloccaOggetti({ ...p, sfida: { giorno, migliore, giorniDiFila, ultimoGiorno: giorno } });
}

/** Migliore di oggi, oppure null se oggi la sfida non è ancora stata giocata. */
export function miglioreDiOggi(p: Progressi, giorno: string): number | null {
  return p.sfida.giorno === giorno ? p.sfida.migliore : null;
}

export function segnaConsiglio(p: Progressi, id: string): Progressi {
  return p.consigliVisti.includes(id) ? p : { ...p, consigliVisti: [...p.consigliVisti, id] };
}
