/**
 * Involucro minimo dell'SDK CrazyGames v3.
 * Fuori da CrazyGames (sviluppo locale, itch.io) tutte le chiamate diventano innocue,
 * così il gioco resta giocabile ovunque.
 * Documentazione: https://docs.crazygames.com/sdk/intro/
 */

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

interface CrazySdk {
  init(): Promise<void>;
  environment: 'local' | 'crazygames' | 'disabled';
  game: {
    gameplayStart(): void;
    gameplayStop(): void;
    loadingStart(): void;
    loadingStop(): void;
    happytime(): void;
    settings?: { muteAudio?: boolean };
    addSettingsChangeListener?(ascolta: (s: { muteAudio?: boolean }) => void): void;
  };
  data?: Archivio;
  user?: { systemInfo?: { device?: { type?: string }; locale?: string } };
  ad: {
    requestAd(
      type: 'midgame' | 'rewarded',
      callbacks: { adStarted?: () => void; adFinished?: () => void; adError?: (e: unknown) => void },
    ): void;
  };
}

/** Stessa interfaccia di localStorage: il modulo Data dell'SDK la imita. */
export interface Archivio {
  getItem(chiave: string): string | null;
  setItem(chiave: string, valore: string): void;
}

export type Dispositivo = 'desktop' | 'tablet' | 'mobile';

/** Se lo script dell'SDK non risponde entro questo tempo si parte senza. */
const ATTESA_MASSIMA_SDK_MS = 5000;

declare global {
  interface Window {
    CrazyGames?: { SDK: CrazySdk };
  }
}

let sdk: CrazySdk | null = null;

function caricaScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.CrazyGames) return resolve();
    const s = document.createElement('script');
    s.src = SDK_URL;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('SDK CrazyGames non caricato'));
    document.head.appendChild(s);
  });
}

/** Da chiamare una volta all'avvio. Non lancia mai errori: in caso di problemi l'SDK resta spento. */
export async function initCrazyGames(): Promise<boolean> {
  const scaduto = new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), ATTESA_MASSIMA_SDK_MS));
  return Promise.race([avvia(), scaduto]);
}

async function avvia(): Promise<boolean> {
  try {
    await caricaScript();
    const candidate = window.CrazyGames?.SDK;
    if (!candidate) return false;
    await candidate.init();
    if (candidate.environment === 'disabled') return false;
    sdk = candidate;
    return true;
  } catch {
    return false;
  }
}

/** Archivio di riserva fuori da CrazyGames (sviluppo, itch.io); se manca anche questo, una mappa in memoria. */
function archivioLocale(): Archivio {
  try {
    const prova = '__prova__';
    localStorage.setItem(prova, prova);
    localStorage.removeItem(prova);
    return localStorage;
  } catch {
    const memoria = new Map<string, string>();
    return { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => void memoria.set(k, v) };
  }
}

export const crazy = {
  get attivo(): boolean {
    return sdk !== null;
  },
  loadingStart: () => sdk?.game.loadingStart(),
  loadingStop: () => sdk?.game.loadingStop(),
  /** Inizio di una fase di gioco attivo (es. una mano). */
  gameplayStart: () => sdk?.game.gameplayStart(),
  /** Fine della fase di gioco (menu, pausa, fine partita). */
  gameplayStop: () => sdk?.game.gameplayStop(),
  /**
   * Segue l'impostazione muteAudio della piattaforma (obbligatoria per il Full Launch):
   * chiama subito `ascolta` con il valore attuale e poi a ogni cambiamento.
   */
  seguiMuto(ascolta: (muto: boolean) => void): void {
    if (!sdk) return;
    ascolta(sdk.game.settings?.muteAudio === true);
    sdk.game.addSettingsChangeListener?.((s) => ascolta(s.muteAudio === true));
  },
  /** Momento di festa (es. vittoria). */
  happytime: () => sdk?.game.happytime(),

  /**
   * Dove salvare i progressi: il modulo Data dell'SDK su CrazyGames (si sincronizza con l'account),
   * altrimenti localStorage.
   */
  get archivio(): Archivio {
    return sdk?.data ?? archivioLocale();
  },

  /**
   * Lingue preferite del giocatore. CrazyGames chiede di usare la lingua dell'SDK (systemInfo.locale)
   * e, se manca, l'inglese; fuori da CrazyGames valgono quelle del browser.
   */
  get lingue(): readonly string[] {
    const locale = sdk?.user?.systemInfo?.locale;
    if (locale) return [locale];
    if (sdk) return [];
    return typeof navigator === 'undefined' ? [] : [...(navigator.languages ?? [navigator.language])];
  },

  /** Tipo di dispositivo: dall'SDK su CrazyGames, altrimenti dal tipo di puntatore. */
  get dispositivo(): Dispositivo {
    const tipo = sdk?.user?.systemInfo?.device?.type;
    if (tipo === 'desktop' || tipo === 'tablet' || tipo === 'mobile') return tipo;
    return window.matchMedia?.('(pointer: coarse)').matches ? 'mobile' : 'desktop';
  },

  /**
   * Pubblicità con premio, sempre facoltativa. Risolve true se il giocatore si è guadagnato il premio.
   * Fuori da CrazyGames, o se lo spot non è disponibile, il premio si dà comunque: il gioco non deve
   * punire chi non riceve la pubblicità.
   */
  rewardedAd(onStart?: () => void, onEnd?: () => void): Promise<boolean> {
    return new Promise((resolve) => {
      if (!sdk) return resolve(true);
      sdk.ad.requestAd('rewarded', {
        adStarted: onStart,
        adFinished: () => {
          onEnd?.();
          resolve(true);
        },
        adError: () => {
          onEnd?.();
          resolve(true);
        },
      });
    });
  },

  /**
   * Pubblicità tra una partita e l'altra. La promessa si risolve sempre,
   * anche senza SDK o in caso di errore: il gioco riprende comunque.
   * Durante lo spot l'audio va messo in muto (onStart / onEnd).
   */
  midgameAd(onStart?: () => void, onEnd?: () => void): Promise<void> {
    return new Promise((resolve) => {
      if (!sdk) return resolve();
      const fine = () => {
        onEnd?.();
        resolve();
      };
      sdk.ad.requestAd('midgame', { adStarted: onStart, adFinished: fine, adError: fine });
    });
  },
};
