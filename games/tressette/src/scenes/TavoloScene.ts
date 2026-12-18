/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione della scena (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { type Carta, type Momento, PERSONAGGI, battuta, creaRng, stessaCarta, t, ventaglio } from '@giochi/carte';
import {
  COLORI,
  FONT_TITOLI,
  creaPillola,
  creaTastoAudio,
  suoni,
  textureCarta,
} from '@giochi/carte/phaser';
import { crazy } from '@giochi/crazygames';
import { type EsitoGiocata, type Giocata, type Istantanea, PartitaDue } from '../regole/partita';
import { sceltaIA } from '../regole/ia';
import { forza, vincitorePresa } from '../regole/tressette';
import { Incontro } from '../regole/incontro';
import { giornoDi, registraPartita, registraSfida, segnaConsiglio, semeDelGiorno } from '../progressi';
import { TEXTURE } from './risorse';
import { nuoviOggetti } from '../collezione';
import { textureScelta, textureTovaglia } from './decorazioni';
import { annunciaSbloccati, creaTastoTondo, iconaAnnulla, iconaLampadina, iconaPausa, mostraConsiglio, mostraPausa, mostraRegole } from './sovrapposizioni';
import { stato } from './stato';
import { pannelloFineMano, pannelloFinePartita, pannelloFineSfida } from './tavolo/finali';
import { CONSIGLI, type Consiglio, GUIDA, TESTI } from '../testi';
import { mostraGuida, pannelloFineGuida } from './tavolo/guida';
import {
  IO,
  IA,
  W_CARTA,
  H_CARTA,
  W_MANO,
  H_MANO,
  W_AVV,
  H_AVV,
  W_PICCOLA,
  H_PICCOLA,
  BARRA_Y,
  RITRATTO,
  AVV,
  AVV_RAGGIO,
  AVV_PASSO,
  FUMETTO,
  PROMEMORIA_Y,
  TAVOLO_Y,
  TAVOLO_DX,
  TAVOLO_ROT,
  TURNO_Y,
  MANO_DAL_FONDO,
  MANO_RAGGIO,
  MANO_PASSO,
  MAZZO,
  MUCCHIO,
  TAZZINA,
  BICCHIERE,
  AUDIO,
  PAUSA,
  AIUTO,
  ANNULLA,
  ALFA_TASTO_SPENTO,
  CONSIGLIO,
  SOLLEVA_GIOCABILE,
  SOLLEVA_SOPRA,
  GRIGIO_NON_GIOCABILE,
  OMBRA,
  ORO,
  VERDE_PRENDE,
  T_GIOCATA,
  T_PAUSA_PRESA,
  T_RACCOLTA,
  T_PESCA,
  T_MOSTRA_PESCATA,
  T_GIRA,
  MOSTRA_PESCATA,
  T_TRA_PESCATE,
  T_DISTRIBUZIONE,
  T_TRA_CARTE_DISTRIBUITE,
  T_PENSA_IA,
  T_FUMETTO,
  T_ACCUSI,
  ACCUSI_Y,
  ACCUSI_LARGHEZZA,
  PROBABILITA_BATTUTA,
  LIVELLO_SUGGERIMENTI,
  type Punto,
  formattaTerzi,
  ordinaMano,
} from './tavolo/impaginazione';

/** La sfida del giorno si gioca contro il campione del paese. */
export const INDICE_AVVERSARIO_SFIDA = 3;

export interface DatiTavolo {
  indiceAvversario: number;
  incontro?: Incontro;
  /** Giorno della sfida (AAAA-MM-GG): una sola mano, mazzo uguale per tutti. */
  sfida?: string;
  /** Mano di prova: l'avversario spiega mentre si gioca; niente record né salvataggi. */
  guidata?: boolean;
  /** Dove si va dopo la mano di prova (quello che il giocatore aveva scelto nel menu). */
  poi?: DatiTavolo;
}

/** Centro verticale del riquadro della guida: sopra la mano dell'avversario, lascia liberi tavolo e promemoria. */
const GUIDA_Y = 270;
/** Quando si parla delle carte pescate dall'avversario, il riquadro scende per lasciarle vedere. */
const GUIDA_Y_BASSA = 780;

/** Tavolo dell'osteria: tovaglia a quadri, punteggio, mazzo, prese, avversario con le sue battute. */
export class TavoloScene extends Phaser.Scene {
  private partita!: PartitaDue;
  private incontro!: Incontro;
  private indiceAvversario = 0;
  private avversario = PERSONAGGI[0]!;
  private sfida: string | null = null;
  private guidata = false;
  private poi?: DatiTavolo;
  /** Spiegazioni già date in questa mano di prova. */
  private spiegati = new Set<Consiglio>();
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
  /** Stato prima della mia ultima carta: il tasto "Annulla" ci riporta lì. */
  private primaDellaMossa: Istantanea | null = null;
  /** Aiuto e Annulla si usano una volta per mano, così la partita resta una sfida. */
  private aiutoUsato = false;
  private annullato = false;
  private tastoAiuto?: Phaser.GameObjects.Container;
  private tastoAnnulla?: Phaser.GameObjects.Container;

  constructor() {
    super('Tavolo');
  }

  /** Texture del dorso scelto nella collezione. */
  private dorso = '';

  init(dati: DatiTavolo): void {
    this.indiceAvversario = dati.indiceAvversario;
    this.avversario = PERSONAGGI[dati.indiceAvversario] ?? PERSONAGGI[0]!;
    this.sfida = dati.sfida ?? null;
    this.guidata = dati.guidata ?? false;
    this.poi = dati.poi;
    this.spiegati = new Set();
    this.incontro = dati.incontro ?? new Incontro(stato.progressi.obiettivo);
  }

  create(): void {
    const { width, height } = this.scale;
    const p = stato.progressi;
    this.dorso = textureScelta(p, 'dorso');
    this.add.image(width / 2, height / 2, textureTovaglia(this, p));
    this.add.image(TAZZINA.x, TAZZINA.y, textureScelta(p, 'mangiare')).setDisplaySize(110, 110).setAngle(-12);
    this.add.image(BICCHIERE.x, BICCHIERE.y, textureScelta(p, 'bere')).setDisplaySize(104, 104);
    this.disegnaAvversario();

    // La sfida del giorno usa lo stesso mazzo per tutti e un'IA senza caso.
    const rng = this.sfida ? creaRng(semeDelGiorno(this.sfida)) : Math.random;
    this.rngIA = this.sfida ? creaRng(semeDelGiorno(this.sfida) + 1) : Math.random;
    // La sfida del giorno si gioca sempre con le regole base, per essere uguale per tutti.
    // Nella mano di prova si comincia sempre noi, e senza accusi.
    const primo = this.sfida || this.guidata ? IO : this.incontro.primo;
    this.partita = new PartitaDue(rng, primo, !this.sfida && !this.guidata && stato.progressi.accusi);
    this.oggetti = [];
    this.immaginiTavolo = [];
    this.bloccato = true;
    this.inPausa = false;
    this.fumetto = undefined;
    this.consiglio = undefined;
    this.selezionata = null;
    this.suggerita = null;
    this.dueTocchi = crazy.dispositivo !== 'desktop';
    this.primaDellaMossa = null;
    this.aiutoUsato = false;
    this.annullato = false;
    this.tastoAiuto = undefined;
    this.tastoAnnulla = undefined;

    creaTastoAudio(this, AUDIO.x, AUDIO.y).setDepth(10);
    creaTastoTondo(this, PAUSA.x, PAUSA.y, iconaPausa, () => this.pausa()).setDepth(10);
    if (!this.sfida && !this.guidata) this.creaTastiAiuto();
    suoni.avviaAmbiente();
    suoni.mischia();
    crazy.gameplayStart();
    if (this.incontro.smazzate === 0 && !this.guidata) this.time.delayedCall(400, () => this.parla('inizio'));
    void this.distribuisci();
  }

  private get aiuti(): boolean {
    return this.guidata || stato.progressi.aiuti;
  }

  private traccia<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.oggetti.push(o);
    return o;
  }

  /** Carta con la sua ombra; l'ombra segue la carta se questa si muove. */
  private disegnaCarta(c: Carta | null, x: number, y: number, w = W_CARTA, h = H_CARTA): Phaser.GameObjects.Image {
    const ombra = this.traccia(this.add.rectangle(x + OMBRA.dx, y + OMBRA.dy, w * 0.96, h * 0.97, 0x000000, OMBRA.alfa));
    const img = this.traccia(this.add.image(x, y, c ? textureCarta(c) : this.dorso).setDisplaySize(w, h));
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

    // Mano dell'avversario: sempre coperta (la carta pescata si mostra solo mentre arriva).
    const manoAvv = p.mani[IA]!;
    const posAvv = this.posizioniAvversario(manoAvv.length);
    manoAvv.forEach((c, i) => {
      if (this.nascosta(c)) return;
      const pos = posAvv[i]!;
      this.disegnaCarta(null, pos.x, pos.y, W_AVV, H_AVV).setAngle(pos.angolo ?? 0);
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
    this.aggiornaTasti();
  }

  private disegnaAvversario(): void {
    const { x, y, lato } = RITRATTO;
    this.add.circle(x + 4, y + 6, lato / 2, 0x000000, 0.35);
    this.add.image(x, y, TEXTURE.ritratto(this.avversario.id)).setDisplaySize(lato, lato);
    const nome = creaPillola(this, x, y + lato / 2 + 14, t(this.avversario.nome), 18);
    // I nomi lunghi (es. "Grandpa Peppino") non devono uscire dal bordo sinistro.
    nome.x = Math.max(x, nome.getBounds().width / 2 + 6);
    this.add.existing(nome);
  }

  /** Fumetto con una battuta dell'avversario, che sparisce da solo. */
  private parla(momento: Momento, probabilita = 1): void {
    if (Math.random() > probabilita) return;
    this.fumetto?.destroy();
    const frase = t(battuta(this.avversario, momento));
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
    this.bloccoPunteggio(56, t(TESTI.tu), mio!, 0);
    this.bloccoPunteggio(width - 56, t(this.avversario.breve), suo!, 1);
    const centro = this.guidata
      ? t(GUIDA.barra)
      : this.sfida
        ? t(TESTI.sfidaBarra)
        : t(TESTI.barraMano(this.incontro.smazzate + 1, this.incontro.totali[0], this.incontro.totali[1], this.incontro.obiettivo));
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
    this.traccia(
      this.add
        .text(width / 2 - 24, PROMEMORIA_Y, `${t(TESTI.piuForte)}  ${t(TESTI.promemoria)}`, { fontFamily: FONT_TITOLI, fontSize: '21px', fontStyle: 'bold', color: '#5e120d' })
        .setOrigin(0.5)
        .setAlpha(0.85),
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
    this.traccia(creaPillola(this, x, y + 62, t(TESTI.prese(n / 2)), 18));
  }

  private disegnaTurno(width: number): void {
    const p = this.partita;
    if (p.finita || this.nascoste.length > 0) return;
    const mio = t(p.tavolo.length === 0 ? TESTI.toccaATe : TESTI.rispondi);
    const testo = p.turno === IO ? mio : t(this.avversario.pensa);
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
      const img = this.add.image(MAZZO.x, MAZZO.y, c ? textureCarta(c) : this.dorso).setDisplaySize(W_PICCOLA, H_PICCOLA).setAngle(-4).setDepth(5);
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

  /** Tween come promessa: si ferma con la pausa insieme agli altri. */
  private anima(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }));
  }

  /**
   * La carta pescata dall'avversario arriva grande al centro, scoperta, per farla vedere;
   * poi si gira e va coperta nella sua mano: da lì in poi va ricordata.
   */
  private async voloMostrato(c: Carta, verso: Punto, ritardo: number): Promise<void> {
    const { x, y, w, h } = MOSTRA_PESCATA;
    const img = this.add.image(MAZZO.x, MAZZO.y, textureCarta(c)).setDisplaySize(W_PICCOLA, H_PICCOLA).setAngle(-4).setDepth(35);
    await this.anima({ targets: img, x, y, angle: 0, displayWidth: w, displayHeight: h, delay: ritardo, duration: T_PESCA, ease: 'Cubic.easeOut' });
    await this.anima({ targets: img, displayWidth: 0, delay: T_MOSTRA_PESCATA, duration: T_GIRA / 2, ease: 'Quad.easeIn' });
    img.setTexture(this.dorso);
    img.setDisplaySize(0, h);
    await this.anima({ targets: img, displayWidth: w, duration: T_GIRA / 2, ease: 'Quad.easeOut' });
    await this.anima({ targets: img, x: verso.x, y: verso.y, angle: verso.angolo ?? 0, displayWidth: W_AVV, displayHeight: H_AVV, duration: T_PESCA, ease: 'Cubic.easeIn' });
    img.destroy();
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
    this.ridisegna();
    await this.mostraAccusi();
    if (this.guidata) {
      await this.spiega(t(GUIDA.benvenuto));
      await this.spiega(t(GUIDA.ordine));
    }
    this.bloccato = false;
    this.ridisegna();
    this.prossimaMossa();
  }

  /** Se la variante è attiva e qualcuno ha combinazioni, le annuncia prima di giocare. */
  private async mostraAccusi(): Promise<void> {
    const p = this.partita;
    const chi = [TESTI.tuMinuscolo, this.avversario.nome];
    const righe = p.accusi.flatMap((accusi, g) => accusi.map((a) => t(TESTI.accuso(chi[g]!, a))));
    if (righe.length === 0) return;
    suoni.presa();
    const testo = [t(TESTI.accusiTitolo).toUpperCase(), ...righe].join('\n');
    const avviso = mostraConsiglio(this, this.scale.width / 2, ACCUSI_Y, ACCUSI_LARGHEZZA, testo);
    await new Promise<void>((fine) => {
      avviso.once('destroy', () => fine());
      this.time.delayedCall(T_ACCUSI, () => avviso.destroy());
    });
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
      if (giocatore === IA) return this.voloMostrato(carta, dest, k * T_TRA_PESCATE);
      return this.volo(carta, dest, W_MANO, H_MANO, k * T_TRA_PESCATE, T_PESCA);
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
      this.primaDellaMossa = this.partita.istantanea();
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
    this.ridisegna();
    if (vince === IO && esito.terziPresa > 0) await this.consigliaUnaVolta('punti');
    if (esito.pescate.length > 0) await this.consigliaUnaVolta('pesca');
    if (esito.pescate.length > 0 && p.mazzo.length === 0) await this.consigliaUnaVolta('ultima');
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
    if (!uscita) void this.consigliaUnaVolta('uscita');
    else if (p.mani[IO]!.some((c) => c.seme === uscita.seme)) void this.consigliaUnaVolta('rispondi');
    else void this.consigliaUnaVolta('liscio');
  }

  /** L'avversario spiega qualcosa; il tavolo resta fermo finché non si preme "Avanti". */
  private async spiega(testo: string, y = GUIDA_Y): Promise<void> {
    const prima = this.bloccato;
    this.bloccato = true;
    this.ridisegna();
    await mostraGuida(this, this.avversario, testo, y);
    this.bloccato = prima;
    this.ridisegna();
  }

  /**
   * Mostra un consiglio del tutorial, se gli aiuti sono attivi e non l'ha già visto.
   * Nella mano di prova li dice l'avversario, tutti, e si aspetta che il giocatore li legga.
   */
  private async consigliaUnaVolta(id: Consiglio): Promise<void> {
    if (this.guidata) {
      if (this.spiegati.has(id)) return;
      this.spiegati.add(id);
      stato.aggiorna((x) => segnaConsiglio(x, id));
      await this.spiega(t(CONSIGLI[id]), id === 'pesca' ? GUIDA_Y_BASSA : GUIDA_Y);
      return;
    }
    if (!this.aiuti || this.consiglio?.active || stato.progressi.consigliVisti.includes(id)) return;
    stato.aggiorna((x) => segnaConsiglio(x, id));
    this.consiglio = mostraConsiglio(this, CONSIGLIO.x, CONSIGLIO.y, CONSIGLIO.larghezza, t(CONSIGLI[id]));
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
      abbandona: () => this.abbandona(),
    });
  }

  /** Lascia la partita: è una sconfitta (azzera la serie). Sfida e mano di prova non contano. */
  private abbandona(): void {
    this.time.paused = false;
    this.tweens.resumeAll();
    if (!this.sfida && !this.guidata) {
      stato.aggiorna((x) => registraPartita(x, this.indiceAvversario, this.avversario.id, false, PERSONAGGI.length));
    }
    this.scene.start('Avvio');
  }

  private riprendi(): void {
    this.inPausa = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    crazy.gameplayStart();
  }

  /**
   * Lampadina e Annulla, ognuno in cambio di uno spot facoltativo e una volta per mano:
   * la lampadina mostra la carta che giocherebbe il campione, Annulla riprende l'ultima carta giocata.
   */
  private creaTastiAiuto(): void {
    const tasto = (pos: Punto, icona: typeof iconaLampadina, etichetta: string, azione: () => void): Phaser.GameObjects.Container => {
      const testo = this.add
        .text(0, 44, etichetta, { fontFamily: FONT_TITOLI, fontSize: '18px', fontStyle: 'bold', color: COLORI.testoChiaro })
        .setOrigin(0.5)
        .setShadow(1, 1, 'rgba(0,0,0,0.8)', 3);
      const tondo = creaTastoTondo(this, 0, 0, icona, azione, 32);
      return this.add.container(pos.x, pos.y, [tondo, testo]).setDepth(10);
    };
    this.tastoAiuto = tasto(AIUTO, iconaLampadina, t(TESTI.aiuto), () => void this.suggerisci());
    this.tastoAnnulla = tasto(ANNULLA, iconaAnnulla, t(TESTI.annulla), () => void this.annulla());
    this.aggiornaTasti();
  }

  private get puoAnnullare(): boolean {
    return !this.annullato && this.primaDellaMossa !== null;
  }

  /** I tasti già usati (o Annulla prima di aver giocato) restano visibili ma spenti. */
  private aggiornaTasti(): void {
    this.tastoAiuto?.setAlpha(this.aiutoUsato ? ALFA_TASTO_SPENTO : 1);
    this.tastoAnnulla?.setAlpha(this.puoAnnullare ? 1 : ALFA_TASTO_SPENTO);
  }

  /** Si può chiedere uno spot solo a tavolo fermo, quando tocca a me. */
  private get tavoloFermo(): boolean {
    const p = this.partita;
    return !this.bloccato && !this.inPausa && p.turno === IO && !p.finita;
  }

  /** Mette in pausa gioco e audio durante uno spot premiato; dice se il premio va dato. */
  private async spotPremiato(): Promise<boolean> {
    this.bloccato = true;
    crazy.gameplayStop();
    const premio = await crazy.rewardedAd(
      () => suoni.sospendi(true),
      () => suoni.sospendi(false),
    );
    crazy.gameplayStart();
    this.bloccato = false;
    return premio;
  }

  /** Riporta il tavolo a prima della mia ultima carta (e di tutto quello che è successo dopo). */
  private async annulla(): Promise<void> {
    const foto = this.primaDellaMossa;
    if (!this.puoAnnullare || !foto || !this.tavoloFermo) return;
    if (!(await this.spotPremiato())) return;
    this.partita.ripristina(foto);
    this.annullato = true;
    this.primaDellaMossa = null;
    this.selezionata = null;
    this.suggerita = null;
    this.consiglio?.destroy();
    this.fumetto?.destroy();
    this.ridisegna();
  }

  private async suggerisci(): Promise<void> {
    const p = this.partita;
    if (this.aiutoUsato || !this.tavoloFermo) return;
    if (await this.spotPremiato()) {
      this.aiutoUsato = true;
      this.suggerita = sceltaIA(p, IO, LIVELLO_SUGGERIMENTI);
    }
    this.ridisegna();
  }

  /* ---------------------------------- Fine ---------------------------------- */

  private fine(): void {
    crazy.gameplayStop();
    if (this.guidata) return this.fineGuidata();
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

  private fineMano(punti: readonly [number, number]): void {
    this.parla(punti[0] >= punti[1] ? 'perdePresa' : 'prende');
    pannelloFineMano(this, {
      numero: this.incontro.smazzate,
      punti,
      totali: this.incontro.totali,
      obiettivo: this.incontro.obiettivo,
      conAccusi: this.partita.accusi.some((a) => a.length > 0),
      prosegui: () => this.scene.restart(this.dati(this.incontro)),
    });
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
    const prima = stato.progressi;
    const primaSbloccati = prima.sbloccati;
    const dopo = stato.aggiorna((x) => registraPartita(x, this.indiceAvversario, this.avversario.id, hoVinto, PERSONAGGI.length));
    annunciaSbloccati(this, nuoviOggetti(prima, dopo));
    const nuovo = dopo.sbloccati > primaSbloccati ? PERSONAGGI[dopo.sbloccati - 1] : undefined;

    const serie = hoVinto && dopo.serie > 1 ? t(TESTI.vittorieDiFila(dopo.serie)) : '';
    pannelloFinePartita(this, {
      hoVinto,
      totali: this.incontro.totali,
      avversario: this.avversario,
      frase: t(battuta(this.avversario, hoVinto ? 'perde' : 'vince')),
      novita: nuovo ? t(TESTI.nuovoAvversario(nuovo.nome)) : serie,
      rivincita: () => void this.dopoSpot(() => this.scene.restart(this.dati(new Incontro(stato.progressi.obiettivo)))),
      menu: () => void this.dopoSpot(() => this.scene.start('Avvio')),
    });
  }

  /** Fine della mano di prova: niente pubblicità né record, solo l'invito a giocare davvero. */
  private fineGuidata(): void {
    const punti = this.partita.punteggio();
    suoni.vittoria();
    const poi = this.poi ?? { indiceAvversario: this.indiceAvversario };
    pannelloFineGuida(this, {
      chi: this.avversario,
      punti,
      obiettivo: stato.progressi.obiettivo,
      gioca: () => this.scene.restart({ ...poi, incontro: poi.incontro ?? new Incontro(stato.progressi.obiettivo) }),
      menu: () => this.scene.start('Avvio'),
    });
  }

  /** Fine della sfida del giorno: punti fatti, migliore di oggi e giorni di fila. */
  private fineSfida(giorno: string): void {
    const [mio, suo] = this.partita.punteggio();
    const prima = stato.progressi;
    const dopo = stato.aggiorna((x) => registraSfida(x, giorno, mio));
    annunciaSbloccati(this, nuoviOggetti(prima, dopo));
    if (mio > suo) {
      crazy.happytime();
      suoni.vittoria();
    } else {
      suoni.sconfitta();
    }
    pannelloFineSfida(this, {
      punti: [mio, suo],
      avversario: this.avversario,
      migliore: dopo.sfida.migliore ?? mio,
      giorniDiFila: dopo.sfida.giorniDiFila,
      riprova: () => void this.dopoSpot(() => this.scene.restart({ indiceAvversario: this.indiceAvversario, sfida: giornoDi(new Date()) })),
      menu: () => void this.dopoSpot(() => this.scene.start('Avvio')),
    });
  }
}
