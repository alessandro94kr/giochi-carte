import Phaser from 'phaser';
import { AvvioScene } from './scenes/AvvioScene';
import { TavoloScene } from './scenes/TavoloScene';

export const LARGHEZZA = 720;
export const ALTEZZA = 1280;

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
