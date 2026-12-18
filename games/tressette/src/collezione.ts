/**
 * Oggetti da sbloccare giocando: tovaglie, dorsi delle carte, qualcosa da mangiare e da bere sul tavolo.
 * Logica pura (niente Phaser): quali oggetti esistono, come si sbloccano, quali sono scelti.
 * Il disegno di ogni oggetto sta in scenes/decorazioni.ts.
 */
import { type Testo } from '@giochi/carte';
import { type Progressi } from './progressi';

export const CATEGORIE = ['tovaglia', 'dorso', 'mangiare', 'bere'] as const;
export type Categoria = (typeof CATEGORIE)[number];
export type Scelte = { [c in Categoria]: string };

export interface Oggetto {
  readonly id: string;
  readonly categoria: Categoria;
  readonly nome: Testo;
  /** Come si sblocca; assente per gli oggetti che si hanno dall'inizio. */
  readonly come?: Testo;
  readonly sbloccato?: (p: Progressi) => boolean;
}

/** Soglie degli sblocchi. */
const VINTE_TOVAGLIA_BLU = 3;
const VINTE_TARALLI = 5;
const VINTE_LIMONCELLO = 10;
const DI_FILA_BIRRA = 2;
const DI_FILA_DORSO_VERDE = 3;
const GIORNI_CANNOLO = 3;
const PUNTI_FIASCO = 8;

export function vinteTotali(p: Progressi): number {
  return Object.values(p.record).reduce((somma, r) => somma + r.vinte, 0);
}

function battuto(p: Progressi, id: string): boolean {
  return (p.record[id]?.vinte ?? 0) > 0;
}

const vinci = (n: number): Testo => ({ it: `Vinci ${n} partite`, en: `Win ${n} games` });
const diFila = (n: number): Testo => ({ it: `Vinci ${n} partite di fila`, en: `Win ${n} games in a row` });
const batti = (it: string, en: string): Testo => ({ it: `Batti ${it}`, en: `Beat ${en}` });

export const OGGETTI: readonly Oggetto[] = [
  { id: 'tovaglia-rossa', categoria: 'tovaglia', nome: { it: 'Tovaglia rossa', en: 'Red tablecloth' } },
  { id: 'tovaglia-blu', categoria: 'tovaglia', nome: { it: 'Tovaglia blu', en: 'Blue tablecloth' }, come: vinci(VINTE_TOVAGLIA_BLU), sbloccato: (p) => vinteTotali(p) >= VINTE_TOVAGLIA_BLU },
  { id: 'tovaglia-verde', categoria: 'tovaglia', nome: { it: 'Tovaglia verde', en: 'Green tablecloth' }, come: batti('Rosa', 'Rosa'), sbloccato: (p) => battuto(p, 'rosa') },
  { id: 'tovaglia-gialla', categoria: 'tovaglia', nome: { it: 'Tovaglia gialla', en: 'Yellow tablecloth' }, come: batti('Zio Totò', 'Uncle Totò'), sbloccato: (p) => battuto(p, 'zio-toto') },

  { id: 'dorso-rosso', categoria: 'dorso', nome: { it: 'Carte rosse', en: 'Red cards' } },
  {
    id: 'dorso-blu',
    categoria: 'dorso',
    nome: { it: 'Carte blu', en: 'Blue cards' },
    come: { it: 'Gioca la sfida del giorno', en: 'Play the daily challenge' },
    sbloccato: (p) => p.sfida.ultimoGiorno !== null,
  },
  { id: 'dorso-verde', categoria: 'dorso', nome: { it: 'Carte verdi', en: 'Green cards' }, come: diFila(DI_FILA_DORSO_VERDE), sbloccato: (p) => p.serieMigliore >= DI_FILA_DORSO_VERDE },
  { id: 'dorso-nero', categoria: 'dorso', nome: { it: 'Carte nere', en: 'Black cards' }, come: batti('il Maresciallo', 'the Marshal'), sbloccato: (p) => battuto(p, 'maresciallo') },

  { id: 'caffe', categoria: 'mangiare', nome: { it: 'Caffè', en: 'Espresso' } },
  { id: 'panino', categoria: 'mangiare', nome: { it: 'Panino con salsiccia', en: 'Sausage sandwich' }, come: batti('Nonno Peppino', 'Grandpa Peppino'), sbloccato: (p) => battuto(p, 'nonno-peppino') },
  { id: 'taralli', categoria: 'mangiare', nome: { it: 'Taralli', en: 'Taralli' }, come: vinci(VINTE_TARALLI), sbloccato: (p) => vinteTotali(p) >= VINTE_TARALLI },
  {
    id: 'cannolo',
    categoria: 'mangiare',
    nome: { it: 'Cannolo', en: 'Cannolo' },
    come: { it: `Sfida del giorno ${GIORNI_CANNOLO} giorni di fila`, en: `Daily challenge ${GIORNI_CANNOLO} days in a row` },
    sbloccato: (p) => p.sfida.giorniDiFila >= GIORNI_CANNOLO,
  },

  { id: 'vino', categoria: 'bere', nome: { it: 'Vino rosso', en: 'Red wine' } },
  { id: 'birra', categoria: 'bere', nome: { it: 'Birra', en: 'Beer' }, come: diFila(DI_FILA_BIRRA), sbloccato: (p) => p.serieMigliore >= DI_FILA_BIRRA },
  { id: 'limoncello', categoria: 'bere', nome: { it: 'Limoncello', en: 'Limoncello' }, come: vinci(VINTE_LIMONCELLO), sbloccato: (p) => vinteTotali(p) >= VINTE_LIMONCELLO },
  {
    id: 'fiasco',
    categoria: 'bere',
    nome: { it: 'Fiasco di vino', en: 'Wine flask' },
    come: { it: `Fai ${PUNTI_FIASCO} punti nella sfida del giorno`, en: `Score ${PUNTI_FIASCO} in the daily challenge` },
    sbloccato: (p) => (p.sfida.migliore ?? 0) >= PUNTI_FIASCO,
  },
];

/** Gli oggetti che si hanno dall'inizio: il primo di ogni categoria. */
export const SCELTE_INIZIALI: Scelte = { tovaglia: 'tovaglia-rossa', dorso: 'dorso-rosso', mangiare: 'caffe', bere: 'vino' };

export function oggettiDi(categoria: Categoria): readonly Oggetto[] {
  return OGGETTI.filter((o) => o.categoria === categoria);
}

export function oggetto(id: string): Oggetto | undefined {
  return OGGETTI.find((o) => o.id === id);
}

/** Un oggetto resta sbloccato per sempre, anche se la condizione poi non vale più (serie, giorni di fila). */
export function posseduto(p: Progressi, o: Oggetto): boolean {
  return !o.sbloccato || p.collezione.includes(o.id);
}

export function quantiPosseduti(p: Progressi): number {
  return OGGETTI.filter((o) => posseduto(p, o)).length;
}

/** Aggiunge alla collezione gli oggetti appena guadagnati e segnala la novità nel menu. */
export function sbloccaOggetti(p: Progressi): Progressi {
  const nuovi = OGGETTI.filter((o) => !posseduto(p, o) && o.sbloccato?.(p)).map((o) => o.id);
  if (nuovi.length === 0) return p;
  return { ...p, collezione: [...p.collezione, ...nuovi], novitaCollezione: true };
}

/** Oggetti presenti in `dopo` e non in `prima`, per annunciarli. */
export function nuoviOggetti(prima: Progressi, dopo: Progressi): Oggetto[] {
  return OGGETTI.filter((o) => dopo.collezione.includes(o.id) && !prima.collezione.includes(o.id));
}

/** Sceglie un oggetto posseduto; se non lo si ha, non cambia niente. */
export function scegli(p: Progressi, id: string): Progressi {
  const o = oggetto(id);
  if (!o || !posseduto(p, o)) return p;
  return { ...p, scelte: { ...p.scelte, [o.categoria]: id } };
}

/** L'oggetto scelto per una categoria (quello iniziale se il salvataggio è vecchio o rovinato). */
export function scelto(p: Progressi, categoria: Categoria): Oggetto {
  const o = oggetto(p.scelte[categoria]);
  return o && o.categoria === categoria && posseduto(p, o) ? o : oggetto(SCELTE_INIZIALI[categoria])!;
}
