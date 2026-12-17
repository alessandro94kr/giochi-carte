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
  };
  ad: {
    requestAd(
      type: 'midgame' | 'rewarded',
      callbacks: { adStarted?: () => void; adFinished?: () => void; adError?: (e: unknown) => void },
    ): void;
  };
}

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
  /** Momento di festa (es. vittoria). */
  happytime: () => sdk?.game.happytime(),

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
