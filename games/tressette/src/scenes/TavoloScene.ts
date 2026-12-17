/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione della scena (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { type Carta, type Momento, PERSONAGGI, SEMI, type Valore, battuta, creaRng, stessaCarta, ventaglio } from '@giochi/carte';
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
import { type EsitoGiocata, type Giocata, PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';
import { forza, vincitorePresa } from '../regole/tressette';
import { Incontro } from '../regole/incontro';
import { giornoDi, registraPartita, registraSfida, segnaConsiglio, semeDelGiorno } from '../progressi';
import { TEXTURE } from './risorse';
import { creaTastoTondo, iconaLampadina, iconaPausa, mostraConsiglio, mostraPausa, mostraRegole } from './sovrapposizioni';
import { stato } from './stato';

const IO = 0;
const IA = 1;

/** La sfida del giorno si gioca contro il campione del paese. */
export const INDICE_AVVERSARIO_SFIDA = 3;

export interface DatiTavolo {
  indiceAvversario: number;
  incontro?: Incontro;
  /** Giorno della sfida (AAAA-MM-GG): una sola mano, mazzo uguale per tutti. */
  sfida?: string;
}

// Dimensioni a schermo, in proporzione 5:8 come la grafica di @giochi/carte.
const W_CARTA = 130; // carte sul tavolo
const H_CARTA = 208;
const W_MANO = 140; // la mia mano
const H_MANO = 224;
const W_AVV = 84; // mano dell'avversario
const H_AVV = 134;
const W_PICCOLA = 70; // mazzo e mucchi delle prese
const H_PICCOLA = 112;

// Posizioni principali.
const BARRA_Y = 62;
const RITRATTO = { x: 84, y: 196, lato: 116 };
const AVV = { x: 390, y: 205 };
const AVV_RAGGIO = 700;
const AVV_PASSO = 3;
const FUMETTO = { x: 150, y: 318 };
const PROMEMORIA_Y = 452;
const TAVOLO_Y = 590;
const TAVOLO_DX = 75;
const TAVOLO_ROT = 6;
const TURNO_Y = 812;
const MANO_DAL_FONDO = 200;
const MANO_RAGGIO = 850;
const MANO_PASSO = 3.6;
const MAZZO = { x: 92, y: 560 };
const MUCCHIO: Record<number, { x: number; y: number }> = { [IO]: { x: 640, y: 830 }, [IA]: { x: 640, y: 390 } };
const TAZZINA = { x: 88, y: 760 };
const BICCHIERE = { x: 640, y: 610 };
const AUDIO = { x: 662, y: 142 };
const PAUSA = { x: 662, y: 214 };
const AIUTO = { x: 70, y: 900 };
/** Fumetto dei consigli: lascia liberi il mio mucchio a destra. */
const CONSIGLIO = { x: 335, y: 800, larghezza: 540 };

const SOLLEVA_GIOCABILE = 26; // le carte giocabili escono un po' dalla mano
const SOLLEVA_SOPRA = 18; // e ancora di più sotto il puntatore, o se scelte col primo tocco
const GRIGIO_NON_GIOCABILE = 0x9a9a9a;
const OMBRA = { dx: 5, dy: 8, alfa: 0.3 };
const ORO = 0xe5b53a;
const VERDE_PRENDE = 0x3f9b4f;

// Tempi (ms).
const T_GIOCATA = 260;
const T_PAUSA_PRESA = 750;
const T_RACCOLTA = 320;
const T_PESCA = 300;
const T_TRA_PESCATE = 160;
const T_DISTRIBUZIONE = 220;
const T_TRA_CARTE_DISTRIBUITE = 45;
const T_PENSA_IA = 650;
const T_FUMETTO = 2200;
const PROBABILITA_BATTUTA = 0.45; // non commenta ogni presa, sarebbe troppo
/** Il suggerimento è la mossa che farebbe il campione. */
const LIVELLO_SUGGERIMENTI = 4;

const FRAZIONI = ['', '⅓', '⅔'];
const NOMI_BREVI: Record<Valore, string> = { 1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: 'F', 9: 'C', 10: 'Re' };
const ORDINE_PROMEMORIA: readonly Valore[] = [3, 2, 1, 10, 9, 8, 7, 6, 5, 4];

/** Consigli del tutorial: ciascuno compare una volta sola, se gli aiuti sono attivi. */
const CONSIGLI = {
  uscita: 'Tocca a te: gioca una carta qualsiasi. Prende la più forte del seme uscito: 3, poi 2, Asso, Re, Cavallo, Fante, 7… fino al 4.',
  rispondi: 'Devi rispondere con lo stesso seme: le altre carte sono grigie. Le carte con il pallino verde prendono.',
  liscio: 'Non hai carte di quel seme: puoi giocare quello che vuoi, ma non prendi. Scarta una carta che non vale punti.',
  punti: 'Presa! L’Asso vale 1 punto; 2, 3 e figure valgono ⅓. Le altre carte non valgono niente.',
  pesca: 'Dopo ogni presa si pesca. Le carte pescate dall’avversario si vedono: restano scoperte nella sua mano.',
  ultima: 'Il mazzo è finito: ora chi fa l’ultima presa guadagna 1 punto in più.',
} as const;
type Consiglio = keyof typeof CONSIGLI;

interface Punto {
  x: number;
  y: number;
  angolo?: number;
}

function formattaTerzi(t: number): string {
  const interi = Math.floor(t / 3);
  const frazione = FRAZIONI[t % 3]!;
  return interi === 0 && frazione ? frazione : `${interi}${frazione}`;
}

/** Tavolo dell'osteria: tovaglia a quadri, punteggio, mazzo, prese, avversario con le sue battute. */
export class TavoloScene extends Phaser.Scene {
  private partita!: PartitaDue;
  private incontro!: Incontro;
  private indiceAvversario = 0;
  private avversario = PERSONAGGI[0]!;
  private sfida: string | null = null;
  private rngIA: () => number = Math.random;
  private oggetti: Phaser.GameObjects.GameObject[] = [];
  private immaginiTavolo: Phaser.GameObjects.Image[] = [];
  private fumetto?: Phaser.GameObjects.Container;
  private consiglio?: Phaser.GameObjects.Container;
  private bloccato = false;
  private inPausa = false;
  /** Carte appena pescate o distribuite: non si disegnano finché l'animazione non arriva. */
  private nascoste: Carta[] = [];
  /** Sul telefono il primo tocco solleva la carta, il secondo la gioca. */
  private selezionata: Carta | null = null;
  private suggerita: Carta | null = null;
  private dueTocchi = false;

  constructor() {
    super('Tavolo');
  }

  init(dati: DatiTavolo): void {
    this.indiceAvversario = dati.indiceAvversario;
    this.avversario = PERSONAGGI[dati.indiceAvversario] ?? PERSONAGGI[0]!;
    this.sfida = dati.sfida ?? null;
    this.incontro = dati.incontro ?? new Incontro(stato.progressi.obiettivo);
  }

  create(): void {
    const { width, height } = this.scale;
    this.add.image(width / 2, height / 2, TEXTURE.tovaglia);
    this.add.image(TAZZINA.x, TAZZINA.y, TEXTURE.tazzina).setDisplaySize(110, 110).setAngle(-12);
    this.add.image(BICCHIERE.x, BICCHIERE.y, TEXTURE.bicchiere).setDisplaySize(104, 104);
    this.disegnaAvversario();

    // La sfida del giorno usa lo stesso mazzo per tutti e un'IA senza caso.
    const rng = this.sfida ? creaRng(semeDelGiorno(this.sfida)) : Math.random;
    this.rngIA = this.sfida ? creaRng(semeDelGiorno(this.sfida) + 1) : Math.random;
    this.partita = new PartitaDue(rng, this.sfida ? IO : this.incontro.primo);
    this.oggetti = [];
    this.immaginiTavolo = [];
    this.bloccato = true;
    this.inPausa = false;
    this.fumetto = undefined;
    this.consiglio = undefined;
    this.selezionata = null;
    this.suggerita = null;
    this.dueTocchi = crazy.dispositivo !== 'desktop';

    creaTastoAudio(this, AUDIO.x, AUDIO.y).setDepth(10);
    creaTastoTondo(this, PAUSA.x, PAUSA.y, iconaPausa, () => this.pausa()).setDepth(10);
    if (!this.sfida) this.creaTastoAiuto();
    suoni.avviaAmbiente();
    suoni.mischia();
    crazy.gameplayStart();
    if (this.incontro.smazzate === 0) this.time.delayedCall(400, () => this.parla('inizio'));
    void this.distribuisci();
  }

  private get aiuti(): boolean {
    return stato.progressi.aiuti;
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

  private nascosta(c: Carta): boolean {
    return this.nascoste.some((n) => stessaCarta(n, c));
  }

  /** Posizioni della mano dell'avversario (ventaglio capovolto, in alto), nell'ordine in cui le tiene. */
  private posizioniAvversario(n: number): Punto[] {
    return ventaglio(n, { cx: AVV.x, cy: AVV.y, raggio: AVV_RAGGIO, passo: AVV_PASSO, capovolto: true });
  }

  private posizioniMano(n: number): Punto[] {
    const { width, height } = this.scale;
    return ventaglio(n, { cx: width / 2, cy: height - MANO_DAL_FONDO, raggio: MANO_RAGGIO, passo: MANO_PASSO });
  }

  /**
   * Ridisegna lo stato. `origine` fa arrivare con un'animazione l'ultima carta giocata;
   * `extra` è una carta appena giocata che chiude la presa, mostrata prima di assegnarla.
   */
  private ridisegna(origine?: Punto, extra?: Giocata): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    const { width } = this.scale;
    const p = this.partita;

    this.disegnaBarra(width);
    this.disegnaMazzo();
    this.disegnaMucchio(IA);
    this.disegnaMucchio(IO);
    if (this.aiuti) this.disegnaPromemoria(width);

    // Mano dell'avversario: coperta, tranne le carte che gli abbiamo visto pescare.
    const manoAvv = p.mani[IA]!;
    const posAvv = this.posizioniAvversario(manoAvv.length);
    manoAvv.forEach((c, i) => {
      if (this.nascosta(c)) return;
      const scoperta = p.scoperte[IA]!.some((s) => stessaCarta(s, c));
      const pos = posAvv[i]!;
      this.disegnaCarta(scoperta ? c : null, pos.x, pos.y, W_AVV, H_AVV).setAngle(pos.angolo ?? 0);
    });

    // Carte sul tavolo, leggermente ruotate come appoggiate a mano.
    const sulTavolo = extra ? [...p.tavolo, extra] : p.tavolo;
    if (sulTavolo.length === 2 && this.aiuti) {
      const vince = vincitorePresa(sulTavolo.map((g) => g.carta));
      const lato = vince === 0 ? -1 : 1;
      const alone = this.traccia(this.add.graphics({ x: width / 2 + lato * TAVOLO_DX, y: TAVOLO_Y }));
      alone.fillStyle(ORO, 0.55).fillRoundedRect(-W_CARTA / 2 - 9, -H_CARTA / 2 - 9, W_CARTA + 18, H_CARTA + 18, 16);
      alone.setAngle(lato * TAVOLO_ROT);
    }
    this.immaginiTavolo = sulTavolo.map((g, i) => {
      const lato = i === 0 ? -1 : 1;
      return this.disegnaCarta(g.carta, width / 2 + lato * TAVOLO_DX, TAVOLO_Y).setAngle(lato * TAVOLO_ROT);
    });
    const ultima = this.immaginiTavolo.at(-1);
    if (origine && ultima) {
      const arrivo = { x: ultima.x, y: ultima.y, angle: ultima.angle };
      ultima.setPosition(origine.x, origine.y).setAngle(origine.angolo ?? 0);
      this.tweens.add({ targets: ultima, ...arrivo, duration: T_GIOCATA, ease: 'Cubic.easeOut' });
    }

    if (!this.consiglio?.active) this.disegnaTurno(width);
    this.disegnaMano();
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
    const fumetto = this.add.container(FUMETTO.x, FUMETTO.y, [g, testo]).setScale(0.6).setAlpha(0).setDepth(20);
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
    this.bloccoPunteggio(width - 56, this.avversario.breve.it, suo!, 1);
    const centro = this.sfida
      ? 'SFIDA\ndel giorno'
      : `MANO ${this.incontro.smazzate + 1}\npartita ${this.incontro.totali[0]}–${this.incontro.totali[1]} · a ${this.incontro.obiettivo}`;
    this.traccia(
      this.add
        .text(width / 2, BARRA_Y, centro, { fontFamily: FONT_TITOLI, fontSize: '19px', fontStyle: 'bold', color: COLORI.testoOro, align: 'center' })
        .setOrigin(0.5)
        .setLineSpacing(2)
        .setAlpha(0.9),
    );
  }

  /** Nome e punti (interi più i terzi in piccolo), allineati a sinistra o a destra. */
  private bloccoPunteggio(x: number, nome: string, terziPresi: number, allineamento: 0 | 1): void {
    const dimensione = nome.length > 6 ? 17 : 22;
    const nomeTxt = this.add
      .text(x, BARRA_Y, nome, { fontFamily: FONT_TITOLI, fontSize: `${dimensione}px`, fontStyle: 'bold', color: COLORI.testoChiaro })
      .setOrigin(allineamento, 0.5)
      .setAlpha(0.8);
    const verso = allineamento === 0 ? 1 : -1;
    const punti = this.add
      .text(x + verso * (nomeTxt.width + 14), BARRA_Y + 2, formattaTerzi(terziPresi), {
        fontFamily: FONT_TITOLI,
        fontSize: '40px',
        fontStyle: 'bold',
        color: COLORI.testoOro,
      })
      .setOrigin(allineamento, 0.5);
    this.traccia(nomeTxt);
    this.traccia(punti);
  }

  /** Promemoria dell'ordine di presa, per chi non conosce il Tressette. */
  private disegnaPromemoria(width: number): void {
    const testo = ORDINE_PROMEMORIA.map((v) => NOMI_BREVI[v]).join(' › ');
    this.traccia(
      this.add
        .text(width / 2, PROMEMORIA_Y, `Più forte:  ${testo}`, { fontFamily: FONT_TITOLI, fontSize: '19px', fontStyle: 'bold', color: '#5e120d' })
        .setOrigin(0.5)
        .setAlpha(0.75),
    );
  }

  private disegnaMazzo(): void {
    const rimaste = this.partita.mazzo.length + this.nascoste.length;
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
    this.traccia(creaPillola(this, x, y + 62, n === 2 ? '1 presa' : `${n / 2} prese`, 18));
  }

  private disegnaTurno(width: number): void {
    const p = this.partita;
    if (p.finita || this.nascoste.length > 0) return;
    const mio = p.tavolo.length === 0 ? 'Tocca a te' : 'Rispondi';
    const testo = p.turno === IO ? mio : this.avversario.pensa.it;
    this.traccia(creaPillola(this, width / 2, TURNO_Y, testo, 26));
  }

  private disegnaMano(): void {
    const p = this.partita;
    const mioTurno = p.turno === IO && !this.bloccato;
    const giocabili = mioTurno ? p.giocabili(IO) : [];
    const uscita = p.tavolo[0]?.carta;
    const mano = ordinaMano(p.mani[IO]!).filter((c) => !this.nascosta(c));
    const posizioni = this.posizioniMano(mano.length);
    mano.forEach((c, i) => {
      const pos = posizioni[i]!;
      const ok = giocabili.some((g) => stessaCarta(g, c));
      const evidenziata = [this.selezionata, this.suggerita].some((s) => s && stessaCarta(s, c));
      const y = pos.y - (ok ? SOLLEVA_GIOCABILE : 0) - (evidenziata ? SOLLEVA_SOPRA : 0);
      const angolo = pos.angolo ?? 0;
      if (evidenziata) this.alone(pos.x, y, angolo, this.suggerita && stessaCarta(this.suggerita, c) ? ORO : 0xffffff);
      const img = this.disegnaCarta(c, pos.x, y, W_MANO, H_MANO).setAngle(angolo);
      if (mioTurno && !ok) img.setTint(GRIGIO_NON_GIOCABILE);
      const prende = ok && uscita !== undefined && c.seme === uscita.seme && forza(c) > forza(uscita);
      if (prende && this.aiuti) this.pallino(pos.x, y, angolo);
      if (!ok) return;
      img.setInteractive({ useHandCursor: true });
      if (!this.dueTocchi) {
        img.on('pointerover', () => img.setY(y - SOLLEVA_SOPRA));
        img.on('pointerout', () => img.setY(y));
      }
      img.on('pointerup', () => {
        if (this.dueTocchi && !(this.selezionata && stessaCarta(this.selezionata, c))) {
          this.selezionata = c;
          this.ridisegna();
          return;
        }
        this.giocaCarta(IO, c, { x: img.x, y: img.y, angolo });
      });
    });
  }

  /** Cornice luminosa dietro una carta della mano (scelta col primo tocco o suggerita). */
  private alone(x: number, y: number, angolo: number, colore: number): void {
    const g = this.traccia(this.add.graphics({ x, y }));
    g.fillStyle(colore, 0.85).fillRoundedRect(-W_MANO / 2 - 8, -H_MANO / 2 - 8, W_MANO + 16, H_MANO + 16, 16);
    g.setAngle(angolo);
  }

  /** Pallino verde nell'angolo in alto a sinistra: questa carta prende. */
  private pallino(x: number, y: number, angolo: number): void {
    const rad = Phaser.Math.DegToRad(angolo);
    const dx = -W_MANO / 2 + 16;
    const dy = -H_MANO / 2 - 14;
    const px = x + dx * Math.cos(rad) - dy * Math.sin(rad);
    const py = y + dx * Math.sin(rad) + dy * Math.cos(rad);
    const g = this.traccia(this.add.graphics({ x: px, y: py }));
    g.fillStyle(0x000000, 0.35).fillCircle(2, 3, 13);
    g.fillStyle(VERDE_PRENDE, 1).fillCircle(0, 0, 13);
    g.lineStyle(3, 0xffffff, 1).strokeCircle(0, 0, 13);
    g.lineStyle(3.5, 0xffffff, 1).beginPath().moveTo(-6, 0).lineTo(-1, 5).lineTo(7, -5).strokePath();
  }

  /* -------------------------------- Animazioni -------------------------------- */

  /** Carta "fantasma" che vola dal mazzo a destinazione; scoperta se la si vede. */
  private volo(c: Carta | null, verso: Punto, w: number, h: number, ritardo: number, durata: number): Promise<void> {
    return new Promise((resolve) => {
      const img = this.add.image(MAZZO.x, MAZZO.y, c ? textureCarta(c) : TEXTURE_DORSO).setDisplaySize(W_PICCOLA, H_PICCOLA).setAngle(-4).setDepth(5);
      this.tweens.add({
        targets: img,
        x: verso.x,
        y: verso.y,
        angle: verso.angolo ?? 0,
        displayWidth: w,
        displayHeight: h,
        delay: ritardo,
        duration: durata,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          img.destroy();
          resolve();
        },
      });
    });
  }

  /** Distribuzione iniziale: dieci carte a testa, una alla volta, dal mazzo. */
  private async distribuisci(): Promise<void> {
    const p = this.partita;
    this.nascoste = [...p.mani[IO]!, ...p.mani[IA]!];
    this.ridisegna();
    const mia = ordinaMano(p.mani[IO]!);
    const posMie = this.posizioniMano(mia.length);
    const posAvv = this.posizioniAvversario(p.mani[IA]!.length);
    const voli = mia.flatMap((c, i) => [
      this.volo(null, posAvv[i]!, W_AVV, H_AVV, (2 * i) * T_TRA_CARTE_DISTRIBUITE, T_DISTRIBUZIONE),
      this.volo(c, { ...posMie[i]!, y: posMie[i]!.y }, W_MANO, H_MANO, (2 * i + 1) * T_TRA_CARTE_DISTRIBUITE, T_DISTRIBUZIONE),
    ]);
    await Promise.all(voli);
    this.nascoste = [];
    this.bloccato = false;
    this.ridisegna();
    this.prossimaMossa();
  }

  /** Le carte pescate volano dal mazzo alle mani, scoperte (la pescata si mostra). */
  private async animaPescate(esito: EsitoGiocata): Promise<void> {
    const p = this.partita;
    if (esito.pescate.length === 0) return;
    this.nascoste = esito.pescate.map((x) => x.carta);
    this.ridisegna();
    const mia = ordinaMano(p.mani[IO]!);
    const posMie = this.posizioniMano(mia.length);
    const posAvv = this.posizioniAvversario(p.mani[IA]!.length);
    const voli = esito.pescate.map(({ giocatore, carta }, k) => {
      const dest =
        giocatore === IO
          ? posMie[mia.findIndex((c) => stessaCarta(c, carta))]!
          : posAvv[p.mani[IA]!.findIndex((c) => stessaCarta(c, carta))]!;
      const [w, h] = giocatore === IO ? [W_MANO, H_MANO] : [W_AVV, H_AVV];
      return this.volo(carta, dest, w, h, k * T_TRA_PESCATE, T_PESCA);
    });
    await Promise.all(voli);
    this.nascoste = [];
  }

  /** "+1⅓" che sale dal mucchio di chi ha preso. */
  private mostraGuadagno(chi: number, terziPresa: number): void {
    if (terziPresa === 0) return;
    const { x, y } = MUCCHIO[chi]!;
    const t = this.add
      .text(x - 40, y - 40, `+${formattaTerzi(terziPresa)}`, {
        fontFamily: FONT_TITOLI,
        fontSize: '40px',
        fontStyle: 'bold',
        color: chi === IO ? COLORI.testoOro : COLORI.testoChiaro,
      })
      .setOrigin(0.5)
      .setDepth(30)
      .setShadow(2, 2, 'rgba(0,0,0,0.8)', 4);
    this.tweens.add({ targets: t, y: y - 120, alpha: 0, delay: 500, duration: 900, onComplete: () => t.destroy() });
  }

  /* ---------------------------------- Mosse ---------------------------------- */

  private giocaCarta(chi: number, c: Carta, origine: Punto): void {
    if (this.bloccato || this.inPausa) return;
    if (chi === IO) {
      this.consiglio?.destroy();
      this.selezionata = null;
      this.suggerita = null;
    }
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
    this.bloccato = true;
    this.ridisegna(origine, { giocatore: chi, carta: c });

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
        onComplete: () => void this.chiudiPresa(chi, c, vince),
      });
    });
  }

  /** Assegna la presa, fa volare le carte pescate e passa alla mossa successiva. */
  private async chiudiPresa(chi: number, c: Carta, vince: number): Promise<void> {
    const p = this.partita;
    const esito = p.gioca(chi, c);
    this.mostraGuadagno(vince, esito.terziPresa);
    await this.animaPescate(esito);
    this.bloccato = false;
    if (vince === IO && esito.terziPresa > 0) this.consigliaUnaVolta('punti');
    if (esito.pescate.length > 0) this.consigliaUnaVolta('pesca');
    if (esito.pescate.length > 0 && p.mazzo.length === 0) this.consigliaUnaVolta('ultima');
    this.ridisegna();
    this.prossimaMossa();
  }

  private prossimaMossa(): void {
    const p = this.partita;
    if (p.finita) return this.fine();
    if (p.turno === IA) {
      this.bloccato = true;
      this.time.delayedCall(T_PENSA_IA, () => {
        this.bloccato = false;
        const carta = sceltaIA(p, IA, this.avversario.livello, this.rngIA);
        this.giocaCarta(IA, carta, { x: AVV.x, y: AVV.y });
      });
      return;
    }
    const uscita = p.tavolo[0]?.carta;
    if (!uscita) this.consigliaUnaVolta('uscita');
    else if (p.mani[IO]!.some((c) => c.seme === uscita.seme)) this.consigliaUnaVolta('rispondi');
    else this.consigliaUnaVolta('liscio');
  }

  /** Mostra un consiglio del tutorial, se gli aiuti sono attivi e non l'ha già visto. */
  private consigliaUnaVolta(id: Consiglio): void {
    if (!this.aiuti || this.consiglio?.active || stato.progressi.consigliVisti.includes(id)) return;
    stato.aggiorna((x) => segnaConsiglio(x, id));
    this.consiglio = mostraConsiglio(this, CONSIGLIO.x, CONSIGLIO.y, CONSIGLIO.larghezza, CONSIGLI[id]);
    this.consiglio.once('destroy', () => {
      if (this.scene.isActive()) this.ridisegna();
    });
  }

  /* ------------------------------ Pausa e aiuto ------------------------------ */

  private pausa(): void {
    if (this.inPausa) return;
    this.inPausa = true;
    this.time.paused = true;
    this.tweens.pauseAll();
    crazy.gameplayStop();
    mostraPausa(this, {
      riprendi: () => this.riprendi(),
      regole: () =>
        mostraRegole(this, () => {
          this.inPausa = false;
          this.pausa();
        }),
      menu: () => {
        this.time.paused = false;
        this.tweens.resumeAll();
        this.scene.start('Avvio');
      },
    });
  }

  private riprendi(): void {
    this.inPausa = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    crazy.gameplayStart();
  }

  /** Lampadina: guardando uno spot facoltativo si vede la carta che giocherebbe il campione. */
  private creaTastoAiuto(): void {
    creaTastoTondo(this, AIUTO.x, AIUTO.y, iconaLampadina, () => void this.suggerisci(), 32).setDepth(10);
    this.add
      .text(AIUTO.x, AIUTO.y + 44, 'Aiuto', { fontFamily: FONT_TITOLI, fontSize: '18px', fontStyle: 'bold', color: COLORI.testoChiaro })
      .setOrigin(0.5)
      .setShadow(1, 1, 'rgba(0,0,0,0.8)', 3)
      .setDepth(10);
  }

  private async suggerisci(): Promise<void> {
    const p = this.partita;
    if (this.bloccato || this.inPausa || p.turno !== IO || p.finita) return;
    this.bloccato = true;
    crazy.gameplayStop();
    const premio = await crazy.rewardedAd(
      () => suoni.sospendi(true),
      () => suoni.sospendi(false),
    );
    crazy.gameplayStart();
    this.bloccato = false;
    if (premio) this.suggerita = sceltaIA(p, IO, LIVELLO_SUGGERIMENTI);
    this.ridisegna();
  }

  /* ---------------------------------- Fine ---------------------------------- */

  private fine(): void {
    crazy.gameplayStop();
    if (this.sfida) return this.fineSfida(this.sfida);
    const punti = this.partita.punteggio();
    this.incontro.registraSmazzata(punti);
    const vincitore = this.incontro.vincitore;
    if (vincitore !== null) return this.finePartita(vincitore);
    stato.aggiorna((x) => ({
      ...x,
      inCorso: {
        avversario: this.avversario.id,
        obiettivo: this.incontro.obiettivo,
        totali: [this.incontro.totali[0], this.incontro.totali[1]],
        smazzate: this.incontro.smazzate,
      },
    }));
    this.fineMano(punti);
  }

  private velo(): void {
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5).setInteractive().setDepth(40);
  }

  /** Riepilogo di fine smazzata: punti della mano e totale della partita. */
  private fineMano([mio, suo]: readonly [number, number]): void {
    const { width, height } = this.scale;
    const cy = height / 2 + 20;
    this.parla(mio >= suo ? 'perdePresa' : 'prende');
    this.velo();
    const pannello = this.add.container(0, 0).setDepth(41);
    pannello.add(creaPannello(this, width / 2, cy, 560, 480));
    const titolo = { fontFamily: FONT_TITOLI, fontSize: '48px', fontStyle: 'bold', color: '#8e1f1f' };
    const riga = { fontFamily: FONT_TITOLI, fontSize: '30px', color: '#2b1d12' };
    const forte = { ...riga, fontStyle: 'bold' };
    const [a, b] = this.incontro.totali;
    pannello.add([
      this.add.text(width / 2, cy - 170, `Fine mano ${this.incontro.smazzate}`, titolo).setOrigin(0.5),
      this.add.text(width / 2 - 200, cy - 90, 'Questa mano', riga).setOrigin(0, 0.5),
      this.add.text(width / 2 + 200, cy - 90, `${mio} – ${suo}`, forte).setOrigin(1, 0.5),
      this.add.text(width / 2 - 200, cy - 30, 'Partita', riga).setOrigin(0, 0.5),
      this.add.text(width / 2 + 200, cy - 30, `${a} – ${b}`, { ...forte, fontSize: '40px', color: '#8e1f1f' }).setOrigin(1, 0.5),
      this.add
        .text(width / 2, cy + 40, `Si vince a ${this.incontro.obiettivo} punti`, { ...riga, fontSize: '24px', fontStyle: 'italic', color: '#6b4206' })
        .setOrigin(0.5),
      creaBottone(this, width / 2, cy + 140, 'Prossima mano', () => this.scene.restart(this.dati(this.incontro)), { larghezza: 360 }),
    ]);
  }

  private dati(incontro: Incontro): DatiTavolo {
    return { indiceAvversario: this.indiceAvversario, incontro };
  }

  /** Pubblicità tra una partita e l'altra (mai durante il gioco), poi si prosegue. */
  private async dopoSpot(prosegui: () => void): Promise<void> {
    await crazy.midgameAd(
      () => suoni.sospendi(true),
      () => suoni.sospendi(false),
    );
    prosegui();
  }

  private finePartita(vincitore: number): void {
    const hoVinto = vincitore === IO;
    if (hoVinto) {
      crazy.happytime();
      suoni.vittoria();
    } else {
      suoni.sconfitta();
    }
    const primaSbloccati = stato.progressi.sbloccati;
    const dopo = stato.aggiorna((x) => registraPartita(x, this.indiceAvversario, this.avversario.id, hoVinto, PERSONAGGI.length));
    const nuovo = dopo.sbloccati > primaSbloccati ? PERSONAGGI[dopo.sbloccati - 1] : undefined;

    const [mio, suo] = this.incontro.totali;
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2 + 20;
    const esito = hoVinto ? { testo: 'Hai vinto!', colore: '#2f6b3a' } : { testo: 'Hai perso', colore: '#b3261e' };
    const frase = battuta(this.avversario, hoVinto ? 'perde' : 'vince').it;

    this.velo();
    const pannello = this.add.container(0, 0).setDepth(41);
    pannello.add(creaPannello(this, cx, cy, 600, 680));
    pannello.add(this.add.image(cx, cy - 340, TEXTURE.ritratto(this.avversario.id)).setDisplaySize(140, 140));
    pannello.add(this.add.text(cx, cy - 220, esito.testo, { fontFamily: FONT_TITOLI, fontSize: '64px', fontStyle: 'bold', color: esito.colore }).setOrigin(0.5));
    const numero = { fontFamily: FONT_TITOLI, fontSize: '96px', fontStyle: 'bold', color: '#2b1d12' };
    const etichetta = { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'bold', color: '#6b4206' };
    pannello.add([
      this.add.text(cx - 110, cy - 110, `${mio}`, numero).setOrigin(0.5),
      this.add.text(cx + 110, cy - 110, `${suo}`, numero).setOrigin(0.5),
      this.add.text(cx, cy - 110, '–', { ...numero, fontSize: '64px' }).setOrigin(0.5),
      this.add.text(cx - 110, cy - 40, 'TU', etichetta).setOrigin(0.5),
      this.add.text(cx + 110, cy - 40, this.avversario.breve.it, etichetta).setOrigin(0.5),
      this.add
        .text(cx, cy + 25, `«${frase}»`, { fontFamily: FONT_TITOLI, fontSize: '26px', fontStyle: 'italic', color: '#2b1d12', align: 'center', wordWrap: { width: 500 } })
        .setOrigin(0.5),
    ]);
    const serie = hoVinto && dopo.serie > 1 ? `${dopo.serie} vittorie di fila!` : '';
    const novita = nuovo ? `Nuovo avversario: ${nuovo.nome.it}!` : serie;
    if (novita) {
      pannello.add(
        this.add.text(cx, cy + 95, novita, { fontFamily: FONT_TITOLI, fontSize: '28px', fontStyle: 'bold', color: '#c27c0e' }).setOrigin(0.5),
      );
    }

    pannello.add([
      creaBottone(this, cx, cy + 180, 'Rivincita', () => void this.dopoSpot(() => this.scene.restart(this.dati(new Incontro(stato.progressi.obiettivo)))), {
        larghezza: 360,
        altezza: 84,
        dimensioneTesto: 40,
      }),
      creaBottone(this, cx, cy + 280, 'Menu', () => void this.dopoSpot(() => this.scene.start('Avvio')), { larghezza: 360, altezza: 70, dimensioneTesto: 32 }),
    ]);
  }

  /** Fine della sfida del giorno: punti fatti, migliore di oggi e giorni di fila. */
  private fineSfida(giorno: string): void {
    const [mio, suo] = this.partita.punteggio();
    const dopo = stato.aggiorna((x) => registraSfida(x, giorno, mio));
    if (mio > suo) {
      crazy.happytime();
      suoni.vittoria();
    } else {
      suoni.sconfitta();
    }
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2 + 20;
    this.velo();
    const pannello = this.add.container(0, 0).setDepth(41);
    const riga = { fontFamily: FONT_TITOLI, fontSize: '28px', color: '#2b1d12', align: 'center' };
    pannello.add([
      creaPannello(this, cx, cy, 600, 620),
      this.add.text(cx, cy - 230, 'Sfida del giorno', { fontFamily: FONT_TITOLI, fontSize: '50px', fontStyle: 'bold', color: '#8e1f1f' }).setOrigin(0.5),
      this.add.text(cx, cy - 130, `${mio} – ${suo}`, { fontFamily: FONT_TITOLI, fontSize: '90px', fontStyle: 'bold', color: '#2b1d12' }).setOrigin(0.5),
      this.add.text(cx, cy - 60, `TU · ${this.avversario.breve.it}`, { ...riga, fontSize: '22px', fontStyle: 'bold', color: '#6b4206' }).setOrigin(0.5),
      this.add.text(cx, cy + 10, `Migliore di oggi: ${dopo.sfida.migliore ?? mio} punti`, riga).setOrigin(0.5),
      this.add
        .text(cx, cy + 55, `${dopo.sfida.giorniDiFila} ${dopo.sfida.giorniDiFila === 1 ? 'giorno' : 'giorni'} di fila · domani carte nuove`, { ...riga, fontSize: '22px', fontStyle: 'italic', color: '#6b4206' })
        .setOrigin(0.5),
      creaBottone(this, cx, cy + 150, 'Riprova', () => void this.dopoSpot(() => this.scene.restart({ indiceAvversario: this.indiceAvversario, sfida: giornoDi(new Date()) })), {
        larghezza: 340,
        altezza: 84,
        dimensioneTesto: 40,
      }),
      creaBottone(this, cx, cy + 245, 'Menu', () => void this.dopoSpot(() => this.scene.start('Avvio')), { larghezza: 340, altezza: 70, dimensioneTesto: 32 }),
    ]);
  }
}

/** Ordine di visualizzazione della mano: per seme, poi per valore. */
function ordinaMano(mano: readonly Carta[]): Carta[] {
  return [...mano].sort((a, b) => SEMI.indexOf(a.seme) - SEMI.indexOf(b.seme) || a.valore - b.valore);
}
