/**
 * Lingua dei testi. Per ora italiano e inglese: ogni testo è un oggetto { it, en }
 * (lo stesso formato delle battute dei personaggi). Aggiungere una lingua = aggiungere
 * una chiave qui e la traduzione accanto a ogni testo.
 */
export const LINGUE = ['it', 'en'] as const;
export type Lingua = (typeof LINGUE)[number];
export type Testo = Readonly<Record<Lingua, string>>;

const PREDEFINITA: Lingua = 'en';

let corrente: Lingua = PREDEFINITA;

/** Lingua del browser: italiano a chi ha il browser in italiano, inglese a tutti gli altri. */
export function linguaDelBrowser(preferenze: readonly string[] = navigatorLanguages()): Lingua {
  const trovata = preferenze.map((l) => l.slice(0, 2).toLowerCase()).find((l): l is Lingua => (LINGUE as readonly string[]).includes(l));
  return trovata ?? PREDEFINITA;
}

function navigatorLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

export function impostaLingua(l: Lingua): void {
  corrente = l;
}

export function lingua(): Lingua {
  return corrente;
}

/** Il testo nella lingua corrente. */
export function t(testo: Testo): string {
  return testo[corrente];
}
