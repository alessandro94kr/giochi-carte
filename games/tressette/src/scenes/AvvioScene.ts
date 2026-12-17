import Phaser from 'phaser';
import { caricaTextureCarte } from '@giochi/carte/phaser';
import { crazy, initCrazyGames } from '@giochi/crazygames';

/** Avvia l'SDK di CrazyGames (se presente), prepara le carte e mostra il menu iniziale. */
export class AvvioScene extends Phaser.Scene {
  constructor() {
    super('Avvio');
  }

  create(): void {
    const { width, height } = this.scale;
    const stato = this.add.text(width / 2, height / 2, 'Caricamento…', { fontSize: '36px', color: '#ffffff' }).setOrigin(0.5);

    void Promise.all([initCrazyGames(), caricaTextureCarte(this)]).then(() => {
      crazy.loadingStop();
      stato.setText('Tressette');
      stato.setFontSize(72).setY(height * 0.35);
      const gioca = this.add
        .text(width / 2, height * 0.55, '  Gioca  ', { fontSize: '48px', color: '#0b3d2e', backgroundColor: '#f2d16b' })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      gioca.on('pointerup', () => this.scene.start('Tavolo'));
    });
    crazy.loadingStart();
  }
}
