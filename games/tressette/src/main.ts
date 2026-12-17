import Phaser from 'phaser';
import { impostaLingua, linguaDelBrowser } from '@giochi/carte';
import { AvvioScene } from './scenes/AvvioScene';
import { TavoloScene } from './scenes/TavoloScene';

export const LARGHEZZA = 720;
export const ALTEZZA = 1280;

/** Oltre 2× i testi pesano in memoria senza guadagno visibile. */
const NITIDEZZA_MASSIMA = 2;

/**
 * Phaser disegna ogni testo su una tela a risoluzione 1, poi la scala (FIT) allo schermo:
 * su un telefono o un monitor grande le scritte vengono sfocate. Qui ogni testo nuovo
 * nasce alla risoluzione con cui verrà davvero mostrato, se non ne chiede già una.
 */
function testiNitidi(): void {
  const fabbrica = Phaser.GameObjects.GameObjectFactory.prototype;
  const originale = fabbrica.text;
  fabbrica.text = function (this: Phaser.GameObjects.GameObjectFactory, x, y, testo, stile) {
    const scala = Math.min(window.innerWidth / LARGHEZZA, window.innerHeight / ALTEZZA) * window.devicePixelRatio;
    const risoluzione = Math.min(NITIDEZZA_MASSIMA, Math.max(1, scala));
    return originale.call(this, x, y, testo, { resolution: risoluzione, ...stile });
  };
}
testiNitidi();

// Prima dei salvataggi (che possono contenere una scelta diversa) vale la lingua del browser.
impostaLingua(linguaDelBrowser());

const gioco = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'gioco',
  backgroundColor: '#2e170a',
  // Verticale, pensato prima per il telefono; FIT lo adatta anche al desktop.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: LARGHEZZA, height: ALTEZZA },
  scene: [AvvioScene, TavoloScene],
});

// Solo in sviluppo: il gioco è raggiungibile dalla console (e dai test nel browser).
if (import.meta.env.DEV) Object.assign(window, { gioco });
