import Phaser from 'phaser';
import { type Carta, nomeCarta, stessaCarta } from '@giochi/carte';
import { TEXTURE_DORSO, textureCarta } from '@giochi/carte/phaser';
import { crazy } from '@giochi/crazygames';
import { PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';

const IO = 0;
const IA = 1;
const W_CARTA = 130;
const H_CARTA = 208; // proporzione 5:8 della grafica in @giochi/carte

/** Tavolo di gioco: le carte sono le texture create da `caricaTextureCarte` nella scena di avvio. */
export class TavoloScene extends Phaser.Scene {
  private partita!: PartitaDue;
  private oggetti: Phaser.GameObjects.GameObject[] = [];
  private info!: Phaser.GameObjects.Text;
  private bloccato = false;

  constructor() {
    super('Tavolo');
  }

  create(): void {
    this.partita = new PartitaDue();
    this.info = this.add.text(20, 20, '', { fontSize: '28px', color: '#ffffff' });
    crazy.gameplayStart();
    this.ridisegna();
    this.prossimaMossa();
  }

  private disegnaCarta(c: Carta | null, x: number, y: number, cliccabile = false): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, c ? textureCarta(c) : TEXTURE_DORSO).setDisplaySize(W_CARTA, H_CARTA);
    if (cliccabile) img.setInteractive({ useHandCursor: true });
    this.oggetti.push(img);
    return img;
  }

  private ridisegna(): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    const { width, height } = this.scale;
    const p = this.partita;

    // Mano dell'avversario, coperta.
    p.mani[IA]!.forEach((_, i, arr) => this.disegnaCarta(null, width / 2 + (i - (arr.length - 1) / 2) * 60, 180));

    // Carte sul tavolo.
    p.tavolo.forEach((g, i) => this.disegnaCarta(g.carta, width / 2 + (i === 0 ? -75 : 75), height / 2));

    // La mia mano, su due file se serve.
    const giocabili = p.turno === IO && !this.bloccato ? p.giocabili(IO) : [];
    const mano = p.mani[IO]!;
    mano.forEach((c, i) => {
      const fila = i < 5 ? 0 : 1;
      const col = i % 5;
      const inFila = fila === 0 ? Math.min(5, mano.length) : mano.length - 5;
      const x = width / 2 + (col - (inFila - 1) / 2) * (W_CARTA + 10);
      const y = height - 368 + fila * (H_CARTA + 16);
      const ok = giocabili.some((g) => stessaCarta(g, c));
      const cont = this.disegnaCarta(c, x, y, ok).setAlpha(ok || p.turno !== IO ? 1 : 0.45);
      if (ok) cont.on('pointerup', () => this.giocaCarta(IO, c));
    });

    const [mio, suo] = p.punteggio();
    this.info.setText(`Tu ${mio} – ${suo} Avversario   ·   Mazzo: ${p.mazzo.length}`);
  }

  private giocaCarta(chi: number, c: Carta): void {
    if (this.bloccato) return;
    const presaCompleta = this.partita.tavolo.length === 1;
    if (presaCompleta) {
      // Mostra le due carte un attimo prima di raccoglierle.
      this.partita.tavolo.push({ giocatore: chi, carta: c });
      this.bloccato = true;
      this.ridisegna();
      this.partita.tavolo.pop();
      this.time.delayedCall(900, () => {
        this.bloccato = false;
        this.partita.gioca(chi, c);
        this.ridisegna();
        this.prossimaMossa();
      });
      return;
    }
    this.partita.gioca(chi, c);
    this.ridisegna();
    this.prossimaMossa();
  }

  private prossimaMossa(): void {
    const p = this.partita;
    if (p.finita) return this.fine();
    if (p.turno === IA) {
      this.bloccato = true;
      this.time.delayedCall(600, () => {
        this.bloccato = false;
        const carta = sceltaIA(p, IA);
        console.debug('IA gioca', nomeCarta(carta));
        this.giocaCarta(IA, carta);
      });
    }
  }

  private fine(): void {
    crazy.gameplayStop();
    const [mio, suo] = this.partita.punteggio();
    if (mio > suo) crazy.happytime();
    const { width, height } = this.scale;
    const esito = mio > suo ? 'Hai vinto!' : mio < suo ? 'Hai perso' : 'Pareggio';
    this.add.text(width / 2, height / 2 - 120, `${esito}\n${mio} – ${suo}`, { fontSize: '56px', color: '#ffffff', align: 'center' }).setOrigin(0.5);
    const ancora = this.add
      .text(width / 2, height / 2 + 40, '  Gioca ancora  ', { fontSize: '44px', color: '#0b3d2e', backgroundColor: '#f2d16b' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    ancora.on('pointerup', async () => {
      // Pubblicità tra una partita e l'altra (mai durante la mano).
      await crazy.midgameAd(() => this.sound.setMute(true), () => this.sound.setMute(false));
      this.scene.restart();
    });
  }
}
