/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione della scena (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { type Carta, type Momento, PERSONAGGI, SEMI, battuta, nomeCarta, stessaCarta, ventaglio } from '@giochi/carte';
import {
  COLORI,
  FONT_TITOLI,
  TEXTURE_DORSO,
  creaBottone,
  creaPannello,
  creaPillola,
  creaTastoAudio,
  suoni,
  textureCarta,
} from '@giochi/carte/phaser';
import { crazy } from '@giochi/crazygames';
import { PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';
import { vincitorePresa } from '../regole/tressette';
import { Incontro } from '../regole/incontro';
import { TEXTURE } from './risorse';

const IO = 0;
const IA = 1;

// Dimensioni a schermo, in proporzione 5:8 come la grafica di @giochi/carte.
const W_CARTA = 130; // carte sul tavolo
const H_CARTA = 208;
const W_MANO = 140; // la mia mano
const H_MANO = 224;
const W_AVV = 84; // mano coperta dell'avversario
const H_AVV = 134;
const W_PICCOLA = 70; // mazzo e mucchi delle prese
const H_PICCOLA = 112;

// Posizioni principali.
const BARRA_Y = 62;
const RITRATTO = { x: 84, y: 196, lato: 116 };
const AVV = { x: 410, y: 205 };
const AVV_RAGGIO = 700;
const AVV_PASSO = 3;
const FUMETTO = { x: 150, y: 318 };
const TAVOLO_Y = 590;
const TAVOLO_DX = 75;
const TAVOLO_ROT = 6;
const TURNO_Y = 800;
const MANO_DAL_FONDO = 200;
const MANO_RAGGIO = 850;
const MANO_PASSO = 3.6;
const MAZZO = { x: 92, y: 560 };
const MUCCHIO: Record<number, { x: number; y: number }> = { [IO]: { x: 640, y: 830 }, [IA]: { x: 640, y: 390 } };
const TAZZINA = { x: 88, y: 790 };
const BICCHIERE = { x: 640, y: 610 };

const SOLLEVA_GIOCABILE = 26; // le carte giocabili escono un po' dalla mano
const SOLLEVA_SOPRA = 18; // e ancora di più sotto il puntatore
const GRIGIO_NON_GIOCABILE = 0x9a9a9a;
const OMBRA = { dx: 5, dy: 8, alfa: 0.3 };

// Tempi (ms).
const T_GIOCATA = 260;
const T_PAUSA_PRESA = 750;
const T_RACCOLTA = 320;
const T_PENSA_IA = 600;
const T_FUMETTO = 2200;
const PROBABILITA_BATTUTA = 0.45; // non commenta ogni presa, sarebbe troppo

const FRAZIONI = ['', '⅓', '⅔'];
const ESITI: Record<number, { testo: string; colore: string }> = {
  1: { testo: 'Hai vinto!', colore: '#2f6b3a' },
  0: { testo: 'Pareggio', colore: '#6b4206' },
  [-1]: { testo: 'Hai perso', colore: '#b3261e' },
};

interface Punto {
  x: number;
  y: number;
  angolo?: number;
}

/** Tavolo dell'osteria: tovaglia a quadri, punteggio, mazzo, prese, avversario con le sue battute. */
export class TavoloScene extends Phaser.Scene {
  private partita!: PartitaDue;
  private incontro!: Incontro;
  private avversario = PERSONAGGI[0]!;
  private oggetti: Phaser.GameObjects.GameObject[] = [];
  private immaginiTavolo: Phaser.GameObjects.Image[] = [];
  private fumetto?: Phaser.GameObjects.Container;
  private bloccato = false;

  constructor() {
    super('Tavolo');
  }

  init(dati: { incontro?: Incontro }): void {
    this.incontro = dati.incontro ?? new Incontro();
  }

  create(): void {
    const { width, height } = this.scale;
    this.add.image(width / 2, height / 2, TEXTURE.tovaglia);
    this.add.image(TAZZINA.x, TAZZINA.y, TEXTURE.tazzina).setDisplaySize(110, 110).setAngle(-12);
    this.add.image(BICCHIERE.x, BICCHIERE.y, TEXTURE.bicchiere).setDisplaySize(104, 104);
    this.disegnaAvversario();

    this.partita = new PartitaDue(Math.random, this.incontro.primo);
    this.bloccato = false;
    this.fumetto = undefined;
    creaTastoAudio(this, 662, 142).setDepth(10);
    suoni.avviaAmbiente();
    suoni.mischia();
    crazy.gameplayStart();
    this.ridisegna();
    if (this.incontro.smazzate === 0) this.time.delayedCall(400, () => this.parla('inizio'));
    this.prossimaMossa();
  }

  private traccia<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.oggetti.push(o);
    return o;
  }

  /** Carta con la sua ombra; l'ombra segue la carta se questa si muove. */
  private disegnaCarta(c: Carta | null, x: number, y: number, w = W_CARTA, h = H_CARTA): Phaser.GameObjects.Image {
    const ombra = this.traccia(this.add.rectangle(x + OMBRA.dx, y + OMBRA.dy, w * 0.96, h * 0.97, 0x000000, OMBRA.alfa));
    const img = this.traccia(this.add.image(x, y, c ? textureCarta(c) : TEXTURE_DORSO).setDisplaySize(w, h));
    const segui = (): void => {
      ombra.setPosition(img.x + OMBRA.dx, img.y + OMBRA.dy).setAngle(img.angle).setVisible(img.visible);
      ombra.setDisplaySize(img.displayWidth * 0.96, img.displayHeight * 0.97);
    };
    this.events.on('postupdate', segui);
    img.once('destroy', () => this.events.off('postupdate', segui));
    return img;
  }

  /** Ridisegna lo stato; `origine` fa arrivare con un'animazione l'ultima carta giocata. */
  private ridisegna(origine?: Punto): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    const { width, height } = this.scale;
    const p = this.partita;

    this.disegnaBarra(width);
    this.disegnaMazzo();
    this.disegnaMucchio(IA);
    this.disegnaMucchio(IO);

    // Mano dell'avversario: ventaglio coperto e capovolto, in alto.
    ventaglio(p.mani[IA]!.length, { cx: AVV.x, cy: AVV.y, raggio: AVV_RAGGIO, passo: AVV_PASSO, capovolto: true }).forEach((pos) =>
      this.disegnaCarta(null, pos.x, pos.y, W_AVV, H_AVV).setAngle(pos.angolo),
    );

    // Carte sul tavolo, leggermente ruotate come appoggiate a mano.
    this.immaginiTavolo = p.tavolo.map((g, i) => {
      const lato = i === 0 ? -1 : 1;
      return this.disegnaCarta(g.carta, width / 2 + lato * TAVOLO_DX, TAVOLO_Y).setAngle(lato * TAVOLO_ROT);
    });
    const ultima = this.immaginiTavolo.at(-1);
    if (origine && ultima) {
      const arrivo = { x: ultima.x, y: ultima.y, angle: ultima.angle };
      ultima.setPosition(origine.x, origine.y).setAngle(origine.angolo ?? 0);
      this.tweens.add({ targets: ultima, ...arrivo, duration: T_GIOCATA, ease: 'Cubic.easeOut' });
    }

    this.disegnaTurno(width);
    this.disegnaMano(width, height);
    if (this.fumetto) this.children.bringToTop(this.fumetto);
  }

  private disegnaAvversario(): void {
    const { x, y, lato } = RITRATTO;
    this.add.circle(x + 4, y + 6, lato / 2, 0x000000, 0.35);
    this.add.image(x, y, TEXTURE.ritratto(this.avversario.id)).setDisplaySize(lato, lato);
    this.add.existing(creaPillola(this, x, y + lato / 2 + 14, this.avversario.nome.it, 18));
  }

  /** Fumetto con una battuta dell'avversario, che sparisce da solo. */
  private parla(momento: Momento, probabilita = 1): void {
    if (Math.random() > probabilita) return;
    this.fumetto?.destroy();
    const frase = battuta(this.avversario, momento).it;
    const testo = this.add
      .text(0, 0, frase, {
        fontFamily: FONT_TITOLI,
        fontSize: '26px',
        fontStyle: 'italic bold',
        color: '#2b1d12',
        wordWrap: { width: 380 },
      })
      .setOrigin(0, 0.5);
    const w = testo.width + 40;
    const h = testo.height + 30;
    testo.setX(20);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(4, -h / 2 + 6, w, h, 18);
    g.fillStyle(COLORI.pergamena, 1).fillRoundedRect(0, -h / 2, w, h, 18);
    g.lineStyle(3, COLORI.oroScuro, 1).strokeRoundedRect(0, -h / 2, w, h, 18);
    g.fillStyle(COLORI.pergamena, 1).fillTriangle(18, -h / 2 + 2, 44, -h / 2 + 2, 8, -h / 2 - 30);
    g.lineStyle(3, COLORI.oroScuro, 1).lineBetween(18, -h / 2, 8, -h / 2 - 30).lineBetween(8, -h / 2 - 30, 44, -h / 2);
    const fumetto = this.add.container(FUMETTO.x, FUMETTO.y, [g, testo]).setScale(0.6).setAlpha(0);
    this.fumetto = fumetto;
    this.tweens.add({ targets: fumetto, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });
    this.time.delayedCall(T_FUMETTO, () =>
      this.tweens.add({ targets: fumetto, alpha: 0, duration: 250, onComplete: () => fumetto.destroy() }),
    );
  }

  private disegnaBarra(width: number): void {
    const g = this.traccia(this.add.graphics());
    g.fillStyle(0x2b1608, 0.82).fillRoundedRect(30, BARRA_Y - 36, width - 60, 72, 20);
    g.lineStyle(2, COLORI.oro, 0.7).strokeRoundedRect(30, BARRA_Y - 36, width - 60, 72, 20);

    const [mio, suo] = this.partita.terziPresi;
    this.bloccoPunteggio(56, 'TU', mio!, 0);
    this.bloccoPunteggio(width - 56, 'NONNO', suo!, 1);
    this.traccia(
      this.add
        .text(width / 2, BARRA_Y, `MANO ${this.incontro.smazzate + 1}\npartita ${this.incontro.totali[0]}–${this.incontro.totali[1]} · a ${this.incontro.obiettivo}`, {
          fontFamily: FONT_TITOLI,
          fontSize: '19px',
          fontStyle: 'bold',
          color: COLORI.testoOro,
          align: 'center',
        })
        .setOrigin(0.5)
        .setLineSpacing(2)
        .setAlpha(0.9),
    );
  }

  /** Nome e punti (interi più i terzi in piccolo), allineati a sinistra o a destra. */
  private bloccoPunteggio(x: number, nome: string, terzi: number, allineamento: 0 | 1): void {
    const interi = Math.floor(terzi / 3);
    const frazione = FRAZIONI[terzi % 3]!;
    const nomeTxt = this.add
      .text(x, BARRA_Y, nome, { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'bold', color: COLORI.testoChiaro })
      .setOrigin(allineamento, 0.5)
      .setAlpha(0.8);
    const verso = allineamento === 0 ? 1 : -1;
    const punti = this.add
      .text(x + verso * (nomeTxt.width + 16), BARRA_Y + 2, `${interi}${frazione}`, {
        fontFamily: FONT_TITOLI,
        fontSize: '40px',
        fontStyle: 'bold',
        color: COLORI.testoOro,
      })
      .setOrigin(allineamento, 0.5);
    this.traccia(nomeTxt);
    this.traccia(punti);
  }

  private disegnaMazzo(): void {
    const rimaste = this.partita.mazzo.length;
    if (rimaste === 0) return;
    const strati = Math.min(4, Math.ceil(rimaste / 5));
    Array.from({ length: strati }).forEach((_, i) =>
      this.disegnaCarta(null, MAZZO.x - i * 2, MAZZO.y - i * 3, W_PICCOLA, H_PICCOLA).setAngle(-4),
    );
    this.traccia(creaPillola(this, MAZZO.x, MAZZO.y + H_PICCOLA / 2 + 30, `${rimaste}`, 22));
  }

  private disegnaMucchio(chi: number): void {
    const n = this.partita.carteVinte[chi]!;
    if (n === 0) return;
    const { x, y } = MUCCHIO[chi]!;
    const strati = Math.min(5, Math.ceil(n / 4));
    Array.from({ length: strati }).forEach((_, i) =>
      this.disegnaCarta(null, x + (i % 2 === 0 ? 0 : 3), y - i * 3, W_PICCOLA, H_PICCOLA).setAngle(84 + (i % 3) * 4),
    );
    this.traccia(creaPillola(this, x, y + 62, `${n / 2} prese`, 18));
  }

  private disegnaTurno(width: number): void {
    const p = this.partita;
    if (p.finita) return;
    const mio = p.tavolo.length === 0 ? 'Tocca a te' : 'Rispondi';
    const testo = p.turno === IO ? mio : 'Il nonno ci pensa…';
    this.traccia(creaPillola(this, width / 2, TURNO_Y, testo, 26));
  }

  private disegnaMano(width: number, height: number): void {
    const p = this.partita;
    const mioTurno = p.turno === IO && !this.bloccato;
    const giocabili = mioTurno ? p.giocabili(IO) : [];
    const mano = ordinaMano(p.mani[IO]!);
    const posizioni = ventaglio(mano.length, { cx: width / 2, cy: height - MANO_DAL_FONDO, raggio: MANO_RAGGIO, passo: MANO_PASSO });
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
      img.on('pointerup', () => this.giocaCarta(IO, c, { x: img.x, y: img.y, angolo: pos.angolo }));
    });
  }

  private giocaCarta(chi: number, c: Carta, origine: Punto): void {
    if (this.bloccato) return;
    suoni.carta();
    const p = this.partita;
    if (p.tavolo.length === 0) {
      p.gioca(chi, c);
      this.ridisegna(origine);
      this.prossimaMossa();
      return;
    }

    // Seconda carta: la mostro, poi le due carte vanno al mucchio di chi prende.
    const prima = p.tavolo[0]!;
    const vince = [prima.giocatore, chi][vincitorePresa([prima.carta, c])]!;
    p.tavolo.push({ giocatore: chi, carta: c });
    this.bloccato = true;
    this.ridisegna(origine);
    p.tavolo.pop();

    const meta = MUCCHIO[vince]!;
    this.time.delayedCall(T_PAUSA_PRESA, () => {
      this.parla(vince === IA ? 'prende' : 'perdePresa', PROBABILITA_BATTUTA);
      suoni.presa();
      this.tweens.add({
        targets: this.immaginiTavolo,
        x: meta.x,
        y: meta.y,
        angle: 90,
        displayWidth: W_PICCOLA,
        displayHeight: H_PICCOLA,
        duration: T_RACCOLTA,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.bloccato = false;
          p.gioca(chi, c);
          this.ridisegna();
          this.prossimaMossa();
        },
      });
    });
  }

  private prossimaMossa(): void {
    const p = this.partita;
    if (p.finita) return this.fine();
    if (p.turno === IA) {
      this.bloccato = true;
      this.time.delayedCall(T_PENSA_IA, () => {
        this.bloccato = false;
        const carta = sceltaIA(p, IA);
        console.debug('IA gioca', nomeCarta(carta));
        this.giocaCarta(IA, carta, { x: AVV.x, y: AVV.y });
      });
    }
  }

  private fine(): void {
    crazy.gameplayStop();
    const punti = this.partita.punteggio();
    this.incontro.registraSmazzata(punti);
    const vincitore = this.incontro.vincitore;
    if (vincitore === null) this.fineMano(punti);
    else this.finePartita(vincitore);
  }

  /** Riepilogo di fine smazzata: punti della mano e totale della partita. */
  private fineMano([mio, suo]: readonly [number, number]): void {
    const { width, height } = this.scale;
    const cy = height / 2 + 20;
    this.parla(mio >= suo ? 'perdePresa' : 'prende');
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.45).setInteractive();
    creaPannello(this, width / 2, cy, 560, 480);
    const titolo = { fontFamily: FONT_TITOLI, fontSize: '48px', fontStyle: 'bold', color: '#8e1f1f' };
    this.add.text(width / 2, cy - 170, `Fine mano ${this.incontro.smazzate}`, titolo).setOrigin(0.5);
    const riga = { fontFamily: FONT_TITOLI, fontSize: '30px', color: '#2b1d12' };
    const forte = { ...riga, fontStyle: 'bold' };
    this.add.text(width / 2 - 200, cy - 90, 'Questa mano', riga).setOrigin(0, 0.5);
    this.add.text(width / 2 + 200, cy - 90, `${mio} – ${suo}`, forte).setOrigin(1, 0.5);
    const [a, b] = this.incontro.totali;
    this.add.text(width / 2 - 200, cy - 30, 'Partita', riga).setOrigin(0, 0.5);
    this.add.text(width / 2 + 200, cy - 30, `${a} – ${b}`, { ...forte, fontSize: '40px', color: '#8e1f1f' }).setOrigin(1, 0.5);
    this.add
      .text(width / 2, cy + 40, `Si vince a ${this.incontro.obiettivo} punti`, { ...riga, fontSize: '24px', fontStyle: 'italic', color: '#6b4206' })
      .setOrigin(0.5);
    creaBottone(this, width / 2, cy + 140, 'Prossima mano', () => this.scene.restart({ incontro: this.incontro }), { larghezza: 360 });
  }

  private finePartita(vincitore: number): void {
    const hoVinto = vincitore === IO;
    if (hoVinto) {
      crazy.happytime();
      suoni.vittoria();
    } else {
      suoni.sconfitta();
    }
    const [mio, suo] = this.incontro.totali;
    const { width, height } = this.scale;
    const cy = height / 2 + 20;
    const { testo: esito, colore: coloreEsito } = ESITI[hoVinto ? 1 : -1]!;
    const frase = battuta(this.avversario, hoVinto ? 'perde' : 'vince').it;

    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.55).setInteractive();
    creaPannello(this, width / 2, cy, 580, 600);
    this.add.image(width / 2, cy - 300, TEXTURE.ritratto(this.avversario.id)).setDisplaySize(140, 140);
    this.add
      .text(width / 2, cy - 180, esito, { fontFamily: FONT_TITOLI, fontSize: '64px', fontStyle: 'bold', color: coloreEsito })
      .setOrigin(0.5);
    const numero = { fontFamily: FONT_TITOLI, fontSize: '96px', fontStyle: 'bold', color: '#2b1d12' };
    this.add.text(width / 2 - 110, cy - 60, `${mio}`, numero).setOrigin(0.5);
    this.add.text(width / 2 + 110, cy - 60, `${suo}`, numero).setOrigin(0.5);
    this.add.text(width / 2, cy - 60, '–', { ...numero, fontSize: '64px' }).setOrigin(0.5);
    const etichetta = { fontFamily: FONT_TITOLI, fontSize: '24px', fontStyle: 'bold', color: '#6b4206' };
    this.add.text(width / 2 - 110, cy + 10, 'TU', etichetta).setOrigin(0.5);
    this.add.text(width / 2 + 110, cy + 10, 'NONNO', etichetta).setOrigin(0.5);
    this.add
      .text(width / 2, cy + 80, `«${frase}»`, {
        fontFamily: FONT_TITOLI,
        fontSize: '28px',
        fontStyle: 'italic',
        color: '#2b1d12',
        align: 'center',
        wordWrap: { width: 480 },
      })
      .setOrigin(0.5);

    creaBottone(this, width / 2, cy + 200, 'Nuova partita', async () => {
      // Pubblicità tra una partita e l'altra (mai durante il gioco).
      await crazy.midgameAd(
        () => suoni.sospendi(true),
        () => suoni.sospendi(false),
      );
      this.scene.restart({ incontro: new Incontro() });
    }, { larghezza: 360 });
  }
}

/** Ordine di visualizzazione della mano: per seme, poi per valore. */
function ordinaMano(mano: readonly Carta[]): Carta[] {
  return [...mano].sort((a, b) => SEMI.indexOf(a.seme) - SEMI.indexOf(b.seme) || a.valore - b.valore);
}
