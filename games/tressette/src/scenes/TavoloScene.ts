import Phaser from 'phaser';
import { type Carta, nomeCarta, stessaCarta } from '@giochi/carte';
import { crazy } from '@giochi/crazygames';
import { PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';

const IO = 0;
const IA = 1;
const W_CARTA = 110;
const H_CARTA = 170;

const COLORI_SEME: Record<Carta['seme'], number> = {
  coppe: 0xc0392b,
  denari: 0xd4a017,
  spade: 0x2c3e50,
  bastoni: 0x27613a,
};
const SIGLA: Record<number, string> = { 1: 'A', 8: 'F', 9: 'C', 10: 'R' };

/**
 * Tavolo di gioco provvisorio: carte disegnate come rettangoli con testo.
 * Le immagini vere delle carte arriveranno dopo, sostituendo `disegnaCarta`.
 */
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

  private disegnaCarta(c: Carta | null, x: number, y: number, cliccabile = false): Phaser.GameObjects.Container {
    const fondo = this.add.rectangle(0, 0, W_CARTA, H_CARTA, c ? 0xfdfaf2 : 0x8e2b2b).setStrokeStyle(3, 0x222222);
    const parti: Phaser.GameObjects.GameObject[] = [fondo];
    if (c) {
      const sigla = SIGLA[c.valore] ?? String(c.valore);
      const colore = `#${COLORI_SEME[c.seme].toString(16).padStart(6, '0')}`;
      parti.push(this.add.text(0, -30, sigla, { fontSize: '56px', color: colore }).setOrigin(0.5));
      parti.push(this.add.text(0, 40, c.seme, { fontSize: '22px', color: colore }).setOrigin(0.5));
    }
    const cont = this.add.container(x, y, parti).setSize(W_CARTA, H_CARTA);
    if (cliccabile) cont.setInteractive({ useHandCursor: true });
    this.oggetti.push(cont);
    return cont;
  }

  private ridisegna(): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    const { width, height } = this.scale;
    const p = this.partita;

    // Mano dell'avversario, coperta.
    p.mani[IA]!.forEach((_, i, arr) => this.disegnaCarta(null, width / 2 + (i - (arr.length - 1) / 2) * 60, 150));

    // Carte sul tavolo.
    p.tavolo.forEach((g, i) => this.disegnaCarta(g.carta, width / 2 + (i === 0 ? -70 : 70), height / 2));

    // La mia mano, su due file se serve.
    const giocabili = p.turno === IO && !this.bloccato ? p.giocabili(IO) : [];
    const mano = p.mani[IO]!;
    mano.forEach((c, i) => {
      const fila = i < 5 ? 0 : 1;
      const col = i % 5;
      const inFila = fila === 0 ? Math.min(5, mano.length) : mano.length - 5;
      const x = width / 2 + (col - (inFila - 1) / 2) * (W_CARTA + 14);
      const y = height - 330 + fila * (H_CARTA + 20);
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
