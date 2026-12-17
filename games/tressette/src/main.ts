import Phaser from 'phaser';
import { AvvioScene } from './scenes/AvvioScene';
import { TavoloScene } from './scenes/TavoloScene';

export const LARGHEZZA = 720;
export const ALTEZZA = 1280;

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'gioco',
  backgroundColor: '#0b3d2e',
  // Verticale, pensato prima per il telefono; FIT lo adatta anche al desktop.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: LARGHEZZA, height: ALTEZZA },
  scene: [AvvioScene, TavoloScene],
});
