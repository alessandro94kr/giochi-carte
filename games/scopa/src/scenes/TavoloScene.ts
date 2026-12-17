/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e tempi di impaginazione della scena (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { type Carta, type Momento, PERSONAGGI, type Testo, battuta, creaMazzo, creaRng, idCarta, mischia, stessaCarta, t, ventaglio } from '@giochi/carte';
import { COLORI, FONT_TITOLI, TEXTURE_DORSO, creaPillola, creaTastoAudio, suoni, textureCarta } from '@giochi/carte/phaser';
import { crazy } from '@giochi/crazygames';
import { type EsitoGiocata, type Istantanea, PartitaScopa } from '../regole/partita';
import { sceltaIA, valoreCarta } from '../regole/ia';
import { presePossibili } from '../regole/scopa';
import { Incontro } from '../regole/incontro';
import { giornoDi, registraPartita, registraSfida, segnaConsiglio, semeDelGiorno } from '../progressi';
import { TEXTURE } from './risorse';
import { creaTastoTondo, iconaAnnulla, iconaLampadina, iconaPausa, mostraConsiglio, mostraPausa, mostraRegole } from './sovrapposizioni';
import { stato } from './stato';
import { pannelloFineMano, pannelloFinePartita, pannelloFineSfida } from './tavolo/finali';
import { BATTUTE_SCOPA, CONSIGLI, type Consiglio, GUIDA, TESTI } from '../testi';
import { mostraGuida, pannelloFineGuida } from './tavolo/guida';
import {
  IO,
  IA,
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
  MAZZO,
  MUCCHIO,
  TAZZINA,
  BICCHIERE,
  AUDIO,
  PAUSA,
  AIUTO,
  ANNULLA,
  TURNO_Y,
  ANTEPRIMA_Y,
  MANO_DAL_FONDO,
  MANO_RAGGIO,
  MANO_PASSO,
  ALFA_TASTO_SPENTO,
  CONSIGLIO,
  SOLLEVA_SOPRA,
  OMBRA,
  ORO,
  VERDE_PRENDE,
  T_GIOCATA,
  T_MOSTRA_PRESA,
  T_RACCOLTA,
  T_DISTRIBUZIONE,
  T_TRA_CARTE_DISTRIBUITE,
  T_PENSA_IA,
  T_FUMETTO,
  T_SCOPA,
  PROBABILITA_BATTUTA,
  LIVELLO_SUGGERIMENTI,
  type Punto,
  type PostoTavola,
  postiTavola,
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

/** Centro verticale del riquadro della guida: sopra la tavola, lascia vedere carte in mano e in tavola. */
const GUIDA_Y = 300;
/** Seme fisso del resto del mazzo nella mano di prova: ogni principiante vede la stessa mano. */
const SEME_GUIDA = 1;
/** Una presa "da commentare" vale almeno così (es. il Settebello o due denari). */
const PRESA_IMPORTANTE = 1;

const c = (valore: Carta['valore'], seme: Carta['seme']): Carta => ({ seme, valore });

/**
 * Mazzo della mano di prova: al primo giro il giocatore ha una presa uguale (5 → 5) e una con la somma (7 → 3 + 4).
 * Ordine: mia, sua, mia, sua, mia, sua, poi le 4 della tavola e il resto mischiato.
 */
function mazzoGuidato(): Carta[] {
  const inizio = [c(5, 'bastoni'), c(6, 'coppe'), c(7, 'spade'), c(1, 'spade'), c(2, 'coppe'), c(9, 'denari'), c(5, 'denari'), c(3, 'coppe'), c(4, 'bastoni'), c(10, 'spade')];
  const resto = creaMazzo().filter((x) => !inizio.some((y) => stessaCarta(x, y)));
  return [...inizio, ...mischia(resto, creaRng(SEME_GUIDA))];
}

/** Tavolo dell'osteria: tovaglia a quadri, carte in tavola, mazzo, mucchi delle prese, avversario con le sue battute. */
export class TavoloScene extends Phaser.Scene {
  private partita!: PartitaScopa;
  private incontro!: Incontro;
  private indiceAvversario = 0;
  private avversario = PERSONAGGI[0]!;
  private sfida: string | null = null;
  private guidata = false;
  private poi?: DatiTavolo;
  /** Spiegazioni già date in questa mano di prova. */
  private spiegati = new Set<string>();
  private rngIA: () => number = Math.random;
  private oggetti: Phaser.GameObjects.GameObject[] = [];
  /** Aloni e scritta dell'anteprima: si aggiornano da soli quando il puntatore passa sulle carte. */
  private oggettiAnteprima: Phaser.GameObjects.GameObject[] = [];
  private postiVisibili: { carta: Carta; posto: PostoTavola }[] = [];
  /** Immagini delle carte in tavola, per id: servono alle animazioni di presa. */
  private immaginiTavola = new Map<string, Phaser.GameObjects.Image>();
  private fumetto?: Phaser.GameObjects.Container;
  private consiglio?: Phaser.GameObjects.Container;
  private scelta?: Phaser.GameObjects.Container;
  private bloccato = false;
  private inPausa = false;
  /** Carte che stanno volando: non si disegnano al loro posto finché l'animazione non arriva. */
  private nascoste: Carta[] = [];
  /** Carta della mano scelta (primo tocco sul telefono, o puntatore sopra sul computer). */
  private selezionata: Carta | null = null;
  private suggerita: { carta: Carta; presa: Carta[] } | null = null;
  private dueTocchi = false;
  private primaDellaMossa: Istantanea | null = null;
  private aiutoUsato = false;
  private annullato = false;
  private tastoAiuto?: Phaser.GameObjects.Container;
  private tastoAnnulla?: Phaser.GameObjects.Container;

  constructor() {
    super('Tavolo');
  }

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
    this.add.image(width / 2, height / 2, TEXTURE.tovaglia);
    this.add.image(TAZZINA.x, TAZZINA.y, TEXTURE.tazzina).setDisplaySize(104, 104).setAngle(-12);
    this.add.image(BICCHIERE.x, BICCHIERE.y, TEXTURE.bicchiere).setDisplaySize(100, 100);
    this.disegnaAvversario();

    // La sfida del giorno usa lo stesso mazzo per tutti e un'IA senza caso; la mano di prova un mazzo preparato.
    const rng = this.sfida ? creaRng(semeDelGiorno(this.sfida)) : Math.random;
    this.rngIA = this.sfida ? creaRng(semeDelGiorno(this.sfida) + 1) : Math.random;
    if (this.guidata) this.rngIA = creaRng(SEME_GUIDA);
    const primo = this.sfida || this.guidata ? IO : this.incontro.primo;
    this.partita = new PartitaScopa(rng, primo, this.guidata ? mazzoGuidato() : undefined);
    this.oggetti = [];
    this.immaginiTavola = new Map();
    this.bloccato = true;
    this.inPausa = false;
    this.fumetto = undefined;
    this.consiglio = undefined;
    this.scelta = undefined;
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
    void this.distribuisciInizio();
  }

  private get aiuti(): boolean {
    return this.guidata || stato.progressi.aiuti;
  }

  private traccia<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.oggetti.push(o);
    return o;
  }

  /** Carta con la sua ombra; l'ombra segue la carta se questa si muove. */
  private disegnaCarta(carta: Carta | null, x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
    const ombra = this.traccia(this.add.rectangle(x + OMBRA.dx, y + OMBRA.dy, w * 0.96, h * 0.97, 0x000000, OMBRA.alfa));
    const img = this.traccia(this.add.image(x, y, carta ? textureCarta(carta) : TEXTURE_DORSO).setDisplaySize(w, h));
    const segui = (): void => {
      ombra.setPosition(img.x + OMBRA.dx, img.y + OMBRA.dy).setAngle(img.angle).setVisible(img.visible).setDepth(img.depth);
      ombra.setDisplaySize(img.displayWidth * 0.96, img.displayHeight * 0.97);
    };
    this.events.on('postupdate', segui);
    img.once('destroy', () => {
      this.events.off('postupdate', segui);
      ombra.destroy();
    });
    return img;
  }

  private nascosta(carta: Carta): boolean {
    return this.nascoste.some((n) => stessaCarta(n, carta));
  }

  private posizioniAvversario(n: number): Punto[] {
    return ventaglio(n, { cx: AVV.x, cy: AVV.y, raggio: AVV_RAGGIO, passo: AVV_PASSO, capovolto: true });
  }

  private posizioniMano(n: number): Punto[] {
    const { width, height } = this.scale;
    return ventaglio(n, { cx: width / 2, cy: height - MANO_DAL_FONDO, raggio: MANO_RAGGIO, passo: MANO_PASSO });
  }

  /** Posti della tavola per le carte visibili (quelle in volo restano fuori). */
  private tavolaVisibile(): Carta[] {
    return this.partita.tavolo.filter((x) => !this.nascosta(x));
  }

  /* --------------------------------- Disegno --------------------------------- */

  private ridisegna(): void {
    this.oggetti.forEach((o) => o.destroy());
    this.oggetti = [];
    this.immaginiTavola = new Map();
    this.postiVisibili = [];
    const { width } = this.scale;
    const p = this.partita;

    this.disegnaBarra(width);
    this.disegnaMazzo();
    this.disegnaMucchio(IA);
    this.disegnaMucchio(IO);

    const manoAvv = p.mani[IA]!.filter((x) => !this.nascosta(x));
    this.posizioniAvversario(manoAvv.length).forEach((pos) => {
      this.disegnaCarta(null, pos.x, pos.y, W_AVV, H_AVV).setAngle(pos.angolo ?? 0);
    });

    const tavola = this.tavolaVisibile();
    const posti = postiTavola(tavola.length);
    this.postiVisibili = tavola.map((carta, i) => ({ carta, posto: posti[i]! }));
    this.postiVisibili.forEach(({ carta, posto }) => {
      const img = this.disegnaCarta(carta, posto.x, posto.y, posto.w, posto.h).setAngle(posto.angolo ?? 0).setDepth(2);
      this.immaginiTavola.set(idCarta(carta), img);
    });

    this.disegnaMano();
    this.aggiornaAnteprima();
    if (this.fumetto) this.children.bringToTop(this.fumetto);
    this.aggiornaTasti();
  }

  /** Aloni verdi sotto le carte che si prenderebbero e la scritta del turno (o dell'anteprima). */
  private aggiornaAnteprima(): void {
    this.oggettiAnteprima.forEach((o) => o.destroy());
    this.oggettiAnteprima = [];
    const anteprima = this.anteprima();
    this.postiVisibili
      .filter(({ carta }) => anteprima.some((x) => stessaCarta(x, carta)))
      .forEach(({ posto }) => this.oggettiAnteprima.push(this.alone(posto, VERDE_PRENDE)));
    if (!this.consiglio?.active && !this.scelta?.active) this.disegnaTurno(this.scale.width);
  }

  /** Carte in tavola che la carta scelta (o suggerita) prenderebbe: si illuminano di verde. */
  private anteprima(): Carta[] {
    if (this.suggerita) return this.suggerita.presa;
    if (!this.selezionata || !this.aiuti) return [];
    const prese = presePossibili(this.selezionata, this.partita.tavolo);
    return prese.length === 1 ? prese[0]! : prese.flat();
  }

  private alone(posto: PostoTavola, colore: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics({ x: posto.x, y: posto.y }).setDepth(1);
    g.fillStyle(colore, 0.85).fillRoundedRect(-posto.w / 2 - 8, -posto.h / 2 - 8, posto.w + 16, posto.h + 16, 14);
    g.setAngle(posto.angolo ?? 0);
    return g;
  }

  private disegnaAvversario(): void {
    const { x, y, lato } = RITRATTO;
    this.add.circle(x + 4, y + 6, lato / 2, 0x000000, 0.35);
    this.add.image(x, y, TEXTURE.ritratto(this.avversario.id)).setDisplaySize(lato, lato);
    const nome = creaPillola(this, x, y + lato / 2 + 14, t(this.avversario.nome), 18);
    nome.x = Math.max(x, nome.getBounds().width / 2 + 6);
    this.add.existing(nome);
  }

  /** Fumetto con una battuta dell'avversario, che sparisce da solo. */
  private parla(momento: Momento, probabilita = 1): void {
    if (Math.random() > probabilita) return;
    this.dici(t(battuta(this.avversario, momento)));
  }

  private dici(frase: string): void {
    this.fumetto?.destroy();
    const testo = this.add
      .text(0, 0, frase, { fontFamily: FONT_TITOLI, fontSize: '26px', fontStyle: 'italic bold', color: '#2b1d12', wordWrap: { width: 380 } })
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
    this.time.delayedCall(T_FUMETTO, () => this.tweens.add({ targets: fumetto, alpha: 0, duration: 250, onComplete: () => fumetto.destroy() }));
  }

  private disegnaBarra(width: number): void {
    const g = this.traccia(this.add.graphics());
    g.fillStyle(0x2b1608, 0.82).fillRoundedRect(30, BARRA_Y - 36, width - 60, 72, 20);
    g.lineStyle(2, COLORI.oro, 0.7).strokeRoundedRect(30, BARRA_Y - 36, width - 60, 72, 20);
    // In partita si vedono i punti della partita; nella sfida e nella prova, le scope fatte finora.
    const unaMano = this.guidata || this.sfida;
    const [mio, suo] = unaMano ? this.partita.scope : this.incontro.totali;
    this.bloccoPunteggio(56, t(TESTI.tu), mio!, 0);
    this.bloccoPunteggio(width - 56, t(this.avversario.breve), suo!, 1);
    let centro = t(TESTI.barraMano(this.incontro.smazzate + 1, this.incontro.totali[0], this.incontro.totali[1], this.incontro.obiettivo));
    if (this.sfida) centro = t(TESTI.sfidaBarra);
    if (this.guidata) centro = t(GUIDA.barra);
    this.traccia(
      this.add
        .text(width / 2, BARRA_Y, centro, { fontFamily: FONT_TITOLI, fontSize: '19px', fontStyle: 'bold', color: COLORI.testoOro, align: 'center' })
        .setOrigin(0.5)
        .setLineSpacing(2)
        .setAlpha(0.9),
    );
  }

  private bloccoPunteggio(x: number, nome: string, punti: number, allineamento: 0 | 1): void {
    const dimensione = nome.length > 6 ? 17 : 22;
    const nomeTxt = this.traccia(
      this.add
        .text(x, BARRA_Y, nome, { fontFamily: FONT_TITOLI, fontSize: `${dimensione}px`, fontStyle: 'bold', color: COLORI.testoChiaro })
        .setOrigin(allineamento, 0.5)
        .setAlpha(0.8),
    );
    const verso = allineamento === 0 ? 1 : -1;
    this.traccia(
      this.add
        .text(x + verso * (nomeTxt.width + 14), BARRA_Y + 2, `${punti}`, { fontFamily: FONT_TITOLI, fontSize: '40px', fontStyle: 'bold', color: COLORI.testoOro })
        .setOrigin(allineamento, 0.5),
    );
  }

  private disegnaMazzo(): void {
    const rimaste = this.partita.mazzo.length + this.nascoste.length;
    if (rimaste === 0) return;
    const strati = Math.min(4, Math.ceil(rimaste / 6));
    Array.from({ length: strati }).forEach((_, i) => this.disegnaCarta(null, MAZZO.x - i * 2, MAZZO.y - i * 3, W_PICCOLA, H_PICCOLA).setAngle(-4));
    this.traccia(creaPillola(this, MAZZO.x, MAZZO.y + H_PICCOLA / 2 + 28, `${this.partita.mazzo.length}`, 22));
  }

  /** Mucchio delle prese: dorsi, e sotto le carte delle scope messe di traverso, scoperte. */
  private disegnaMucchio(chi: number): void {
    const p = this.partita;
    const n = p.mucchi[chi]!.length;
    if (n === 0) return;
    const { x, y } = MUCCHIO[chi]!;
    p.carteScopa[chi]!.forEach((carta, i) => {
      this.disegnaCarta(carta, x - 10 + i * 8, y + 4 + i * 4, W_PICCOLA, H_PICCOLA).setAngle(90);
    });
    const strati = Math.min(5, Math.ceil(n / 5));
    Array.from({ length: strati }).forEach((_, i) => this.disegnaCarta(null, x + (i % 2 === 0 ? 0 : 3), y - i * 3, W_PICCOLA, H_PICCOLA).setAngle(-3 + (i % 3) * 3));
    const scope = p.scope[chi]!;
    const testo = scope > 0 ? `${t(TESTI.carte(n))} · ${t(TESTI.scope(scope))}` : t(TESTI.carte(n));
    const pillola = this.traccia(creaPillola(this, x, y + 74, testo, 17));
    pillola.x = Math.min(x, this.scale.width - pillola.getBounds().width / 2 - 6);
  }

  private disegnaTurno(width: number): void {
    const p = this.partita;
    if (p.finita || this.nascoste.length > 0 || this.bloccato) {
      if (p.turno === IA && !p.finita && this.nascoste.length === 0) this.oggettiAnteprima.push(creaPillola(this, width / 2, TURNO_Y, t(this.avversario.pensa), 26));
      return;
    }
    if (p.turno !== IO) return;
    const selez = this.selezionata ?? this.suggerita?.carta;
    if (!selez || !this.aiuti) {
      this.oggettiAnteprima.push(creaPillola(this, width / 2, TURNO_Y, t(TESTI.toccaATe), 26));
      return;
    }
    // Anteprima a parole: "7 prende 3 + 4" oppure "resta in tavola".
    const prese = presePossibili(selez, p.tavolo);
    const presa = this.suggerita?.presa ?? (prese.length === 1 ? prese[0]! : null);
    let frase = `${selez.valore} ${t(TESTI.prende)} ${prese.map((x) => x.map((y) => y.valore).join(' + ')).join(' / ')}`;
    if (presa) frase = `${selez.valore} ${t(TESTI.prende)} ${presa.map((y) => y.valore).join(' + ')}`;
    if (prese.length === 0) frase = `${selez.valore} ${t(TESTI.restaInTavola)}`;
    if (presa && presa.length === p.tavolo.length && !p.ultimaGiocata) frase += `  ·  ${t(TESTI.scopa)}`;
    this.oggettiAnteprima.push(creaPillola(this, width / 2, ANTEPRIMA_Y, frase, 26).setDepth(3));
  }

  private disegnaMano(): void {
    const p = this.partita;
    const mioTurno = p.turno === IO && !this.bloccato && !this.inPausa;
    const mano = ordinaMano(p.mani[IO]!).filter((x) => !this.nascosta(x));
    const posizioni = this.posizioniMano(mano.length);
    mano.forEach((carta, i) => {
      const pos = posizioni[i]!;
      const scelta = [this.selezionata, this.suggerita?.carta].some((s) => s && stessaCarta(s, carta));
      const y = pos.y - (scelta ? SOLLEVA_SOPRA : 0);
      const angolo = pos.angolo ?? 0;
      if (scelta) this.aloneMano(pos.x, y, angolo, this.suggerita && stessaCarta(this.suggerita.carta, carta) ? ORO : 0xffffff);
      const img = this.disegnaCarta(carta, pos.x, y, W_MANO, H_MANO).setAngle(angolo).setDepth(2);
      const prese = presePossibili(carta, p.tavolo);
      const segno = mioTurno && this.aiuti && prese.length > 0 ? this.pallino(pos.x, y, angolo, !p.ultimaGiocata && prese.some((x) => x.length === p.tavolo.length)) : null;
      if (!mioTurno) return;
      img.setInteractive({ useHandCursor: true });
      if (!this.dueTocchi) {
        // Sul computer: il puntatore sopra solleva la carta e mostra cosa prende, senza ridisegnare la mano.
        img.on('pointerover', () => {
          img.setY(y - SOLLEVA_SOPRA);
          segno?.setY(segno.getData('y') - SOLLEVA_SOPRA).setDepth(3);
          this.anteprimaDi(carta);
        });
        img.on('pointerout', () => {
          img.setY(y);
          segno?.setY(segno.getData('y'));
          this.anteprimaDi(null);
        });
      }
      img.on('pointerup', () => {
        if (this.dueTocchi && !(this.selezionata && stessaCarta(this.selezionata, carta))) return this.scegli(carta);
        this.provaAGiocare(carta, { x: img.x, y: img.y, angolo });
      });
    });
  }

  /** Primo tocco sul telefono: la carta si solleva e si vede cosa prenderebbe. */
  private scegli(carta: Carta): void {
    if (this.bloccato || this.inPausa) return;
    this.selezionata = carta;
    this.ridisegna();
  }

  private anteprimaDi(carta: Carta | null): void {
    if (this.bloccato || this.inPausa) return;
    this.selezionata = carta;
    this.aggiornaAnteprima();
  }

  private aloneMano(x: number, y: number, angolo: number, colore: number): void {
    const g = this.traccia(this.add.graphics({ x, y }));
    g.fillStyle(colore, 0.85).fillRoundedRect(-W_MANO / 2 - 8, -H_MANO / 2 - 8, W_MANO + 16, H_MANO + 16, 16);
    g.setAngle(angolo);
  }

  /** Pallino verde nell'angolo: questa carta prende. Con la scopa diventa una stella dorata. */
  private pallino(x: number, y: number, angolo: number, scopa: boolean): Phaser.GameObjects.Graphics {
    const rad = Phaser.Math.DegToRad(angolo);
    const dx = -W_MANO / 2 + 18;
    const dy = -H_MANO / 2 - 14;
    const px = x + dx * Math.cos(rad) - dy * Math.sin(rad);
    const py = y + dx * Math.sin(rad) + dy * Math.cos(rad);
    const g = this.traccia(this.add.graphics({ x: px, y: py }));
    g.fillStyle(0x000000, 0.35).fillCircle(2, 3, 15);
    g.fillStyle(scopa ? ORO : VERDE_PRENDE, 1).fillCircle(0, 0, 15);
    g.lineStyle(3, 0xffffff, 1).strokeCircle(0, 0, 15);
    g.lineStyle(3.5, 0xffffff, 1).beginPath().moveTo(-7, 0).lineTo(-2, 6).lineTo(8, -6).strokePath();
    return g.setDepth(3).setData('y', py);
  }

  /* -------------------------------- Animazioni -------------------------------- */

  private vola(img: Phaser.GameObjects.Image, verso: Punto & { w?: number; h?: number }, durata: number, ritardo = 0): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: img,
        x: verso.x,
        y: verso.y,
        angle: verso.angolo ?? 0,
        ...(verso.w ? { displayWidth: verso.w, displayHeight: verso.h } : {}),
        delay: ritardo,
        duration: durata,
        ease: 'Cubic.easeOut',
        onComplete: () => resolve(),
      });
    });
  }

  /** Una carta (scoperta o coperta) vola dal mazzo a destinazione, poi sparisce: la ridisegna lo stato. */
  private async dalMazzo(carta: Carta | null, verso: Punto & { w: number; h: number }, ritardo: number): Promise<void> {
    const img = this.add.image(MAZZO.x, MAZZO.y, carta ? textureCarta(carta) : TEXTURE_DORSO).setDisplaySize(W_PICCOLA, H_PICCOLA).setAngle(-4).setDepth(5);
    await this.vola(img, verso, T_DISTRIBUZIONE, ritardo);
    img.destroy();
  }

  /** Distribuisce le mani (3 + 3) e, all'inizio, le 4 carte della tavola. */
  private async animaDistribuzione(mani: readonly Carta[][], tavola: readonly Carta[]): Promise<void> {
    const p = this.partita;
    this.nascoste = [...mani.flat(), ...tavola];
    this.ridisegna();
    const mia = ordinaMano(p.mani[IO]!);
    const posMie = this.posizioniMano(mia.length);
    const posAvv = this.posizioniAvversario(p.mani[IA]!.length);
    const posTavola = postiTavola(p.tavolo.length);
    const primo = p.turno;
    const voli = mani[primo]!.flatMap((_, i) =>
      [primo, 1 - primo].map((g, k) => {
        const carta = mani[g]![i]!;
        const ritardo = (2 * i + k) * T_TRA_CARTE_DISTRIBUITE;
        if (g === IO) return this.dalMazzo(carta, { ...posMie[mia.findIndex((x) => stessaCarta(x, carta))]!, w: W_MANO, h: H_MANO }, ritardo);
        return this.dalMazzo(null, { ...posAvv[i]!, w: W_AVV, h: H_AVV }, ritardo);
      }),
    );
    const dopoMani = mani.flat().length * T_TRA_CARTE_DISTRIBUITE;
    const voliTavola = tavola.map((carta, i) => {
      const posto = posTavola[p.tavolo.findIndex((x) => stessaCarta(x, carta))] ?? posTavola[i]!;
      return this.dalMazzo(carta, posto, dopoMani + i * T_TRA_CARTE_DISTRIBUITE);
    });
    await Promise.all([...voli, ...voliTavola]);
    this.nascoste = [];
    this.ridisegna();
  }

  private async distribuisciInizio(): Promise<void> {
    const p = this.partita;
    await this.animaDistribuzione([[...p.mani[IO]!], [...p.mani[IA]!]], [...p.tavolo]);
    if (this.guidata) {
      await this.spiega(t(GUIDA.benvenuto));
      await this.spiega(t(GUIDA.valori));
    }
    this.bloccato = false;
    this.ridisegna();
    this.prossimaMossa();
  }

  /** Scritta grande "SCOPA!" al centro della tavola. */
  private festaScopa(): Promise<void> {
    suoni.scopa();
    const { width } = this.scale;
    const scritta = this.add
      .text(width / 2, 590, t(TESTI.scopa), { fontFamily: FONT_TITOLI, fontSize: '110px', fontStyle: 'bold italic', color: '#f2d16b' })
      .setOrigin(0.5)
      .setStroke('#5e120d', 12)
      .setShadow(4, 6, 'rgba(0,0,0,0.6)', 8)
      .setDepth(60)
      .setScale(0.3);
    const sotto = creaPillola(this, width / 2, 690, t(TESTI.scopaSotto), 26).setDepth(60).setAlpha(0);
    this.tweens.add({ targets: scritta, scale: 1, duration: 350, ease: 'Back.easeOut' });
    this.tweens.add({ targets: sotto, alpha: 1, delay: 250, duration: 250 });
    return new Promise((fine) =>
      this.time.delayedCall(T_SCOPA, () => {
        this.tweens.add({
          targets: [scritta, sotto],
          alpha: 0,
          duration: 250,
          onComplete: () => {
            scritta.destroy();
            sotto.destroy();
            fine();
          },
        });
      }),
    );
  }

  /** Avviso breve al centro (es. "Altre 3 carte"), che sparisce da solo. */
  private avviso(testo: string, durata = 1100): Promise<void> {
    const pillola = creaPillola(this, this.scale.width / 2, 610, testo, 30).setDepth(50).setAlpha(0);
    this.tweens.add({ targets: pillola, alpha: 1, duration: 180 });
    return new Promise((fine) =>
      this.time.delayedCall(durata, () =>
        this.tweens.add({
          targets: pillola,
          alpha: 0,
          duration: 200,
          onComplete: () => {
            pillola.destroy();
            fine();
          },
        }),
      ),
    );
  }

  /* ---------------------------------- Mosse ---------------------------------- */

  /** La carta toccata: se prende in più modi si sceglie quale presa fare, altrimenti si gioca subito. */
  private provaAGiocare(carta: Carta, origine: Punto): void {
    if (this.bloccato || this.inPausa) return;
    const prese = presePossibili(carta, this.partita.tavolo);
    if (prese.length <= 1) return void this.giocata(IO, carta, prese[0] ?? [], origine);
    const suggerita = this.suggerita && stessaCarta(this.suggerita.carta, carta) ? this.suggerita.presa : null;
    if (suggerita) return void this.giocata(IO, carta, suggerita, origine);
    void (async () => {
      // Nella mano di prova Peppino spiega prima, poi si sceglie.
      if (this.guidata) await this.consigliaUnaVolta('scelta');
      this.mostraScelta(carta, prese, origine);
      if (!this.guidata) void this.consigliaUnaVolta('scelta');
    })();
  }

  /** Finestrella "Cosa prendi?" con le prese possibili disegnate in piccolo. */
  private mostraScelta(carta: Carta, prese: Carta[][], origine: Punto): void {
    this.scelta?.destroy();
    const { width } = this.scale;
    const w = 600;
    const rigaH = 130;
    const h = 90 + prese.length * rigaH;
    const cy = 600;
    const radice = this.add.container(0, 0).setDepth(70);
    const velo = this.add.rectangle(width / 2, this.scale.height / 2, width, this.scale.height, 0x000000, 0.45).setInteractive();
    velo.on('pointerup', () => {
      radice.destroy();
      this.ridisegna();
    });
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(width / 2 - w / 2 + 6, cy - h / 2 + 10, w, h, 24);
    g.fillStyle(COLORI.pergamena, 1).fillRoundedRect(width / 2 - w / 2, cy - h / 2, w, h, 24);
    g.lineStyle(4, COLORI.oroScuro, 1).strokeRoundedRect(width / 2 - w / 2 + 8, cy - h / 2 + 8, w - 16, h - 16, 18);
    radice.add([velo, g]);
    radice.add(this.add.text(width / 2, cy - h / 2 + 46, t(TESTI.cosaPrendi), { fontFamily: FONT_TITOLI, fontSize: '36px', fontStyle: 'bold', color: '#8e1f1f' }).setOrigin(0.5));
    prese.forEach((presa, i) => {
      const y = cy - h / 2 + 90 + i * rigaH + rigaH / 2;
      const riga = this.add.container(width / 2, y);
      const fondo = this.add.graphics();
      fondo.fillStyle(0xffffff, 0.6).fillRoundedRect(-w / 2 + 30, -rigaH / 2 + 8, w - 60, rigaH - 16, 16);
      fondo.lineStyle(2, COLORI.oro, 1).strokeRoundedRect(-w / 2 + 30, -rigaH / 2 + 8, w - 60, rigaH - 16, 16);
      riga.add(fondo);
      // A sinistra la carta giocata, poi la freccia e le carte che prende.
      const passo = 78;
      const inizio = -w / 2 + 100;
      riga.add(this.add.image(inizio, 0, textureCarta(carta)).setDisplaySize(68, 109));
      riga.add(this.add.text(inizio + 70, 0, '→', { fontFamily: FONT_TITOLI, fontSize: '44px', fontStyle: 'bold', color: '#8e1f1f' }).setOrigin(0.5));
      presa.forEach((x, k) => riga.add(this.add.image(inizio + 150 + k * passo, 0, textureCarta(x)).setDisplaySize(68, 109)));
      const valore = presa.reduce((s, x) => s + valoreCarta(x), 0);
      riga.setData('valore', valore);
      riga.setSize(w - 60, rigaH - 16).setInteractive({ useHandCursor: true });
      riga.on('pointerup', () => {
        radice.destroy();
        void this.giocata(IO, carta, presa, origine);
      });
      radice.add(riga);
    });
    this.scelta = radice;
    radice.setAlpha(0);
    this.tweens.add({ targets: radice, alpha: 1, duration: 150 });
  }

  /**
   * Una giocata con animazione: la carta va in tavola; se prende, resta un attimo sopra le carte prese
   * (illuminate), poi tutte volano al mucchio. Dopo: scopa, nuova distribuzione o fine mano.
   */
  private async giocata(chi: number, carta: Carta, presa: Carta[], origine: Punto): Promise<void> {
    if (this.bloccato || this.inPausa) return;
    const p = this.partita;
    if (chi === IO) {
      this.primaDellaMossa = p.istantanea();
      this.consiglio?.destroy();
      this.selezionata = null;
      this.suggerita = null;
    }
    this.bloccato = true;
    suoni.carta();

    // 1. La carta lascia la mano e va in tavola: sopra la prima carta presa, o nel suo nuovo posto.
    this.nascoste = [carta];
    this.ridisegna();
    const [w, h] = chi === IO ? [W_MANO, H_MANO] : [W_AVV, H_AVV];
    const volante = this.add.image(origine.x, origine.y, textureCarta(carta)).setDisplaySize(w, h).setAngle(origine.angolo ?? 0).setDepth(30);
    const posti = postiTavola(p.tavolo.length + (presa.length === 0 ? 1 : 0));
    const primaPresa = presa[0] ? p.tavolo.findIndex((x) => stessaCarta(x, presa[0]!)) : -1;
    const arrivo = primaPresa >= 0 ? { ...posti[primaPresa]!, x: posti[primaPresa]!.x + 28, y: posti[primaPresa]!.y - 28 } : posti[p.tavolo.length]!;
    await this.vola(volante, arrivo, T_GIOCATA);

    // 2. Le carte prese si illuminano, poi volano al mucchio insieme alla carta giocata.
    const prese = presa.map((x) => this.immaginiTavola.get(idCarta(x))).filter((x): x is Phaser.GameObjects.Image => x !== undefined);
    if (presa.length > 0) {
      const aloni = prese.map((img) => {
        const g = this.add.graphics({ x: img.x, y: img.y }).setDepth(img.depth - 1);
        g.fillStyle(chi === IO ? VERDE_PRENDE : 0xe0574b, 0.9).fillRoundedRect(-img.displayWidth / 2 - 8, -img.displayHeight / 2 - 8, img.displayWidth + 16, img.displayHeight + 16, 14);
        g.setAngle(img.angle);
        return g;
      });
      await this.attendi(T_MOSTRA_PRESA);
      aloni.forEach((g) => g.destroy());
      suoni.presa();
      const meta = MUCCHIO[chi]!;
      await Promise.all([volante, ...prese].map((img) => this.vola(img, { ...meta, angolo: 0, w: W_PICCOLA, h: H_PICCOLA }, T_RACCOLTA)));
    }
    volante.destroy();
    const esito = p.gioca(chi, carta, presa);
    this.nascoste = [];
    if (esito.fine) {
      // Le carte rimaste vanno a chi ha preso per ultimo: si vedono partire prima di ridisegnare.
      await this.raccogliResto(esito);
    }
    this.ridisegna();
    await this.dopoGiocata(esito);
  }

  private attendi(ms: number): Promise<void> {
    return new Promise((fine) => this.time.delayedCall(ms, fine));
  }

  private async raccogliResto(esito: EsitoGiocata): Promise<void> {
    if (esito.rimaste.length === 0 || esito.rimasteA === null) return;
    // Ridisegno con le rimaste ancora in tavola (lo stato le ha già spostate nel mucchio).
    const chi: Testo = esito.rimasteA === IO ? TESTI.te : this.avversario.nome;
    this.partita.tavolo.push(...esito.rimaste);
    this.ridisegna();
    await this.avviso(t(TESTI.restoA(chi)), 1300);
    const immagini = esito.rimaste.map((x) => this.immaginiTavola.get(idCarta(x))).filter((x): x is Phaser.GameObjects.Image => x !== undefined);
    suoni.presa();
    await Promise.all(immagini.map((img) => this.vola(img, { ...MUCCHIO[esito.rimasteA!]!, angolo: 0, w: W_PICCOLA, h: H_PICCOLA }, T_RACCOLTA)));
    this.partita.tavolo.splice(0);
  }

  private async dopoGiocata(esito: EsitoGiocata): Promise<void> {
    const p = this.partita;
    if (esito.scopa) {
      const frasi = BATTUTE_SCOPA[this.avversario.id];
      const elenco = esito.giocatore === IA ? frasi?.fa : frasi?.subisce;
      if (elenco?.length) this.dici(t(elenco[Math.floor(Math.random() * elenco.length)]!));
      await this.festaScopa();
      await this.consigliaUnaVolta('scopa');
    } else if (esito.presa.length > 0) {
      const valore = [esito.carta, ...esito.presa].reduce((s, x) => s + valoreCarta(x), 0);
      if (valore >= PRESA_IMPORTANTE) this.parla(esito.giocatore === IA ? 'prende' : 'perdePresa', PROBABILITA_BATTUTA * 2);
    }
    if (esito.distribuite) {
      await this.avviso(t(p.mazzo.length === 0 ? TESTI.ultimeCarte : TESTI.nuoveCarte), 900);
      suoni.mischia();
      await this.animaDistribuzione(esito.distribuite, []);
      await this.consigliaUnaVolta('distribuzione');
      if (p.mazzo.length === 0) await this.consigliaUnaVolta('ultima');
    }
    this.bloccato = false;
    this.ridisegna();
    this.prossimaMossa();
  }

  private prossimaMossa(): void {
    const p = this.partita;
    if (p.finita) return this.fine();
    if (p.turno === IA) {
      this.bloccato = true;
      this.ridisegna();
      void (async () => {
        if (this.guidata && !this.spiegati.has('avversario')) {
          this.spiegati.add('avversario');
          await this.spiega(t(GUIDA.avversario));
          this.bloccato = true;
        }
        await this.attendi(T_PENSA_IA);
        this.bloccato = false;
        const scelta = sceltaIA(p, IA, this.avversario.livello, this.rngIA);
        const indice = p.mani[IA]!.findIndex((x) => stessaCarta(x, scelta.carta));
        const pos: Punto = this.posizioniAvversario(p.mani[IA]!.length)[indice] ?? AVV;
        await this.giocata(IA, scelta.carta, scelta.presa, { x: pos.x, y: pos.y, angolo: pos.angolo });
      })();
      return;
    }
    // Consigli per chi impara: cosa può fare con le carte che ha.
    const mosse = p.mosse(IO);
    const uguale = mosse.some((m) => m.prese.some((x) => x.length === 1 && x[0]!.valore === m.carta.valore));
    const somma = mosse.some((m) => m.prese.some((x) => x.length > 1));
    if (uguale) void this.consigliaUnaVolta('uguale');
    else if (somma) void this.consigliaUnaVolta('somma');
    else if (mosse.every((m) => m.prese.length === 0)) void this.consigliaUnaVolta('nessuna');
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
   * Un consiglio, se gli aiuti sono attivi e non l'ha già visto.
   * Nella mano di prova li dice l'avversario, tutti, e si aspetta che il giocatore li legga.
   */
  private async consigliaUnaVolta(id: Consiglio): Promise<void> {
    if (this.guidata) {
      if (this.spiegati.has(id)) return;
      this.spiegati.add(id);
      stato.aggiorna((x) => segnaConsiglio(x, id));
      await this.spiega(t(CONSIGLI[id]));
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
    });
  }

  private riprendi(): void {
    this.inPausa = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    crazy.gameplayStart();
    this.ridisegna();
  }

  /** Lampadina (mossa consigliata) e Annulla, ognuno in cambio di uno spot facoltativo e una volta per mano. */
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

  private aggiornaTasti(): void {
    this.tastoAiuto?.setAlpha(this.aiutoUsato ? ALFA_TASTO_SPENTO : 1);
    this.tastoAnnulla?.setAlpha(this.puoAnnullare ? 1 : ALFA_TASTO_SPENTO);
  }

  private get tavoloFermo(): boolean {
    const p = this.partita;
    return !this.bloccato && !this.inPausa && p.turno === IO && !p.finita;
  }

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
    if (this.aiutoUsato || !this.tavoloFermo) return;
    if (await this.spotPremiato()) {
      this.aiutoUsato = true;
      this.suggerita = sceltaIA(this.partita, IO, LIVELLO_SUGGERIMENTI);
    }
    this.ridisegna();
  }

  /* ---------------------------------- Fine ---------------------------------- */

  private fine(): void {
    crazy.gameplayStop();
    const conteggio = this.partita.conteggio();
    const punti = conteggio.totale;
    if (this.guidata) return this.riepilogo(t(TESTI.fineMano(1)), '', t(TESTI.avanti), () => this.fineGuidata(punti));
    if (this.sfida) return this.riepilogo(t(TESTI.fineSfida), '', t(TESTI.avanti), () => this.fineSfida(this.sfida!, punti));
    this.incontro.registraSmazzata(punti);
    this.ridisegna();
    const numero = this.incontro.smazzate;
    const vincitore = this.incontro.vincitore;
    const sotto = `${t(TESTI.partita)}: ${this.incontro.totali[0]} – ${this.incontro.totali[1]}  ·  ${t(TESTI.siVinceA(this.incontro.obiettivo))}`;
    if (vincitore !== null) return this.riepilogo(t(TESTI.fineMano(numero)), sotto, t(TESTI.avanti), () => this.finePartita(vincitore));
    stato.aggiorna((x) => ({
      ...x,
      inCorso: { avversario: this.avversario.id, obiettivo: this.incontro.obiettivo, totali: [this.incontro.totali[0], this.incontro.totali[1]], smazzate: this.incontro.smazzate },
    }));
    this.parla(punti[0] >= punti[1] ? 'perdePresa' : 'prende');
    this.riepilogo(t(TESTI.fineMano(numero)), sotto, t(TESTI.prossimaMano), () => this.scene.restart(this.dati(this.incontro)));
  }

  private riepilogo(titolo: string, sotto: string, bottone: string, prosegui: () => void): void {
    pannelloFineMano(this, { titolo, conteggio: this.partita.conteggio(), avversario: this.avversario.breve, sotto, bottone, prosegui });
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
  private fineGuidata(punti: readonly [number, number]): void {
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

  private fineSfida(giorno: string, [mio, suo]: readonly [number, number]): void {
    const dopo = stato.aggiorna((x) => registraSfida(x, giorno, mio));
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
