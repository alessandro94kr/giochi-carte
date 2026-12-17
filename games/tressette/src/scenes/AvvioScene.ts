/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione della schermata (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { PERSONAGGI, type Seme, ventaglio } from '@giochi/carte';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, creaTastoAudio, suoni, textureCarta } from '@giochi/carte/phaser';
import { crazy, initCrazyGames } from '@giochi/crazygames';
import { TEXTURE, caricaRisorse } from './risorse';

const ASSI: readonly Seme[] = ['coppe', 'denari', 'spade', 'bastoni'];

/** Avvia l'SDK di CrazyGames (se presente), prepara la grafica e mostra il menu iniziale. */
export class AvvioScene extends Phaser.Scene {
  constructor() {
    super('Avvio');
  }

  create(): void {
    const { width, height } = this.scale;
    const stato = this.add
      .text(width / 2, height / 2, 'Caricamento…', { fontFamily: FONT_TITOLI, fontSize: '36px', color: COLORI.testoChiaro })
      .setOrigin(0.5);

    void this.prepara(stato);
  }

  private async prepara(stato: Phaser.GameObjects.Text): Promise<void> {
    crazy.loadingStart();
    await Promise.all([initCrazyGames(), caricaRisorse(this)]);
    crazy.loadingStop();
    stato.destroy();
    this.menu();
  }

  private menu(): void {
    const { width, height } = this.scale;
    const avversario = PERSONAGGI[0]!;
    this.add.image(width / 2, height / 2, TEXTURE.tovaglia);
    this.add.image(600, 1130, TEXTURE.tazzina).setDisplaySize(130, 130).setAngle(20);
    this.add.image(110, 1150, TEXTURE.bicchiere).setDisplaySize(120, 120);

    // Insegna dell'osteria.
    creaPannello(this, width / 2, 210, 600, 250);
    this.add
      .text(width / 2, 180, 'Tressette', { fontFamily: FONT_TITOLI, fontSize: '96px', fontStyle: 'bold italic', color: '#8e1f1f' })
      .setOrigin(0.5)
      .setShadow(3, 3, 'rgba(0,0,0,0.25)', 2);
    this.add
      .text(width / 2, 262, 'al bar del paese', { fontFamily: FONT_TITOLI, fontSize: '34px', fontStyle: 'italic', color: '#6b4206' })
      .setOrigin(0.5);

    // I quattro assi a ventaglio.
    ventaglio(ASSI.length, { cx: width / 2, cy: 560, raggio: 520, passo: 12 }).forEach((pos, i) => {
      this.add.rectangle(pos.x + 6, pos.y + 10, 168, 272, 0x000000, 0.3).setAngle(pos.angolo);
      this.add
        .image(pos.x, pos.y, textureCarta({ seme: ASSI[i]!, valore: 1 }))
        .setDisplaySize(175, 280)
        .setAngle(pos.angolo);
    });

    // Lo sfidante.
    this.add.circle(width / 2 + 4, 832, 66, 0x000000, 0.35);
    this.add.image(width / 2, 826, TEXTURE.ritratto(avversario.id)).setDisplaySize(132, 132);
    this.add
      .text(width / 2, 922, `Sfida ${avversario.nome.it}`, {
        fontFamily: FONT_TITOLI,
        fontSize: '32px',
        fontStyle: 'bold',
        color: COLORI.testoChiaro,
      })
      .setOrigin(0.5)
      .setShadow(2, 2, 'rgba(0,0,0,0.7)', 4);

    creaBottone(this, width / 2, 1030, 'Gioca', () => {
      suoni.sblocca();
      this.scene.start('Tavolo');
    });
    creaTastoAudio(this, 662, 62);
  }
}
