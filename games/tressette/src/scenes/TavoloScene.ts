import Phaser from 'phaser';
import { type Carta, SEMI, nomeCarta, stessaCarta, ventaglio } from '@giochi/carte';
import { TEXTURE_DORSO, textureCarta } from '@giochi/carte/phaser';
import { crazy } from '@giochi/crazygames';
import { PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';

const IO = 0;
const IA = 1;
// Dimensioni a schermo, in proporzione 5:8 come la grafica di @giochi/carte.
const W_CARTA = 130; // carte sul tavolo
const H_CARTA = 208;
const W_MANO = 140; // la mia mano
const H_MANO = 224;
const W_AVV = 84; // mano coperta dell'avversario
const H_AVV = 134;

// Ventaglio della mia mano e di quella avversaria.
const MANO_DAL_FONDO = 200;
const MANO_RAGGIO = 850;
const MANO_PASSO = 3.6;
const AVV_Y = 175;
const AVV_RAGGIO = 700;
const AVV_PASSO = 3;
const SOLLEVA_GIOCABILE = 26; // le carte giocabili escono un po' dalla mano
const SOLLEVA_SOPRA = 18; // e ancora di più sotto il puntatore
const GRIGIO_NON_GIOCABILE = 0x9a9a9a;
const TAVOLO_DX = 75;
const TAVOLO_ROT = 6;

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

  private disegnaCarta(c: Carta | null, x: number, y: number, w = W_CARTA, h = H_CARTA): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, c ? textureCarta(c) : TEXTURE_DORSO).setDisplaySize(w, h);
    this.oggetti.push(img);
    return img;
  }

  private ridisegna(): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    const { width, height } = this.scale;
    const p = this.partita;

    // Mano dell'avversario: ventaglio coperto e capovolto, in alto.
    const avv = p.mani[IA]!;
    ventaglio(avv.length, { cx: width / 2, cy: AVV_Y, raggio: AVV_RAGGIO, passo: AVV_PASSO, capovolto: true }).forEach((pos) =>
      this.disegnaCarta(null, pos.x, pos.y, W_AVV, H_AVV).setAngle(pos.angolo),
    );

    // Carte sul tavolo, leggermente ruotate come appoggiate a mano.
    p.tavolo.forEach((g, i) => {
      const lato = i === 0 ? -1 : 1;
      this.disegnaCarta(g.carta, width / 2 + lato * TAVOLO_DX, height / 2).setAngle(lato * TAVOLO_ROT);
    });

    // La mia mano: ventaglio ordinato per seme e valore; le carte giocabili sono sollevate.
    const mioTurno = p.turno === IO && !this.bloccato;
    const giocabili = mioTurno ? p.giocabili(IO) : [];
    const mano = ordinaMano(p.mani[IO]!);
    const posizioni = ventaglio(mano.length, {
      cx: width / 2,
      cy: height - MANO_DAL_FONDO,
      raggio: MANO_RAGGIO,
      passo: MANO_PASSO,
    });
    mano.forEach((c, i) => {
      const pos = posizioni[i]!;
      const ok = giocabili.some((g) => stessaCarta(g, c));
      const y = pos.y - (ok ? SOLLEVA_GIOCABILE : 0);
      const img = this.disegnaCarta(c, pos.x, y, W_MANO, H_MANO).setAngle(pos.angolo);
      if (mioTurno && !ok) img.setTint(GRIGIO_NON_GIOCABILE);
      if (!ok) return;
      img.setInteractive({ useHandCursor: true });
      img.on('pointerover', () => img.setY(y - SOLLEVA_SOPRA));
      img.on('pointerout', () => img.setY(y));
      img.on('pointerup', () => this.giocaCarta(IO, c));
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

/** Ordine di visualizzazione della mano: per seme, poi per valore. */
function ordinaMano(mano: readonly Carta[]): Carta[] {
  return [...mano].sort((a, b) => SEMI.indexOf(a.seme) - SEMI.indexOf(b.seme) || a.valore - b.valore);
}
