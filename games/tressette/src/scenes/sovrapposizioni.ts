/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione delle finestre (720×1280): dati grafici, non logica */
/**
 * Finestre sopra il gioco: regole, pausa, consigli del tutorial e piccoli tasti rotondi.
 * Ogni finestra è un Container con profondità alta; chi la apre decide cosa fare alla chiusura.
 */
import Phaser from 'phaser';
import { type Carta, SEMI, type Valore, t } from '@giochi/carte';
import { PAGINE_REGOLE as TESTI_REGOLE, TESTI } from '../testi';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, creaPillola, textureCarta } from '@giochi/carte/phaser';
import { type Oggetto } from '../collezione';
import { textureOggetto } from './decorazioni';

const PROFONDITA_FINESTRA = 100;
const VELO_ALFA = 0.6;
const INCHIOSTRO = '#2b1d12';
const ROSSO_TITOLI = '#8e1f1f';

/** Ordine di presa, dalla più forte: è il cuore del Tressette. */
const ORDINE_PRESA: readonly Carta[] = ([3, 2, 1, 10, 9, 8, 7, 6, 5, 4] as const satisfies readonly Valore[]).map((valore) => ({ seme: 'coppe', valore }));
const ASSI: readonly Carta[] = SEMI.map((seme) => ({ seme, valore: 1 }));
const CARTE_CHE_VALGONO: readonly Carta[] = ([1, 3, 2, 10, 9, 8] as const satisfies readonly Valore[]).map((valore) => ({ seme: 'denari', valore }));
const RISPOSTA: readonly Carta[] = [
  { seme: 'spade', valore: 5 },
  { seme: 'spade', valore: 1 },
  { seme: 'bastoni', valore: 3 },
];

interface Pagina {
  /** Carte da mostrare sotto al testo, nell'ordine. */
  carte?: readonly Carta[];
}

/** Illustrazioni delle pagine delle regole (i testi sono in testi.ts). */
const ILLUSTRAZIONI: readonly Pagina[] = [{ carte: ASSI }, { carte: ORDINE_PRESA }, { carte: RISPOSTA }, { carte: CARTE_CHE_VALGONO }, {}];
const PAGINE_REGOLE = TESTI_REGOLE.map((testi, i) => ({ ...testi, ...ILLUSTRAZIONI[i] }));

function velo(scene: Phaser.Scene): Phaser.GameObjects.Rectangle {
  const { width, height } = scene.scale;
  // Interattivo: blocca i tocchi sul tavolo sotto la finestra.
  return scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, VELO_ALFA).setInteractive();
}

/**
 * Le regole in cinque pagine, con le carte disegnate. `allaFine` parte quando si chiude;
 * con `prova`, l'ultima pagina offre anche la mano di prova guidata.
 */
export function mostraRegole(scene: Phaser.Scene, allaFine?: () => void, prova?: () => void): void {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const cy = height / 2;
  const radice = scene.add.container(0, 0).setDepth(PROFONDITA_FINESTRA);
  radice.add(velo(scene));
  radice.add(creaPannello(scene, cx, cy, 640, 860));
  const contenuto = scene.add.container(0, 0);
  radice.add(contenuto);

  const chiudi = (): void => {
    radice.destroy();
    allaFine?.();
  };

  const mostra = (i: number): void => {
    contenuto.removeAll(true);
    const pagina = PAGINE_REGOLE[i]!;
    contenuto.add(
      scene.add
        .text(cx, cy - 340, t(TESTI.comeSiGioca(i + 1, PAGINE_REGOLE.length)), {
          fontFamily: FONT_TITOLI,
          fontSize: '22px',
          fontStyle: 'italic',
          color: '#6b4206',
        })
        .setOrigin(0.5),
    );
    contenuto.add(
      scene.add.text(cx, cy - 290, t(pagina.titolo), { fontFamily: FONT_TITOLI, fontSize: '50px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0.5),
    );
    contenuto.add(
      scene.add
        .text(cx, cy - 230, t(pagina.testo), {
          fontFamily: FONT_TITOLI,
          fontSize: '28px',
          color: INCHIOSTRO,
          align: 'center',
          wordWrap: { width: 540 },
          lineSpacing: 6,
        })
        .setOrigin(0.5, 0),
    );
    const carte = pagina.carte ?? [];
    const passo = Math.min(56, 520 / Math.max(1, carte.length));
    const grandi = carte.length <= ASSI.length;
    const [w, h, passoMassimo] = grandi ? [120, 192, 130] : [80, 128, 56];
    const passoCarte = Math.min(passoMassimo, passo * (grandi ? 3 : 1));
    carte.forEach((carta, k) => {
      const x = cx - ((carte.length - 1) * passoCarte) / 2 + k * passoCarte;
      contenuto.add(scene.add.image(x, cy + 150, textureCarta(carta)).setDisplaySize(w, h));
    });
    if (carte === ORDINE_PRESA) {
      contenuto.add(
        scene.add.text(cx, cy + 245, t(TESTI.piuForteDebole), { fontFamily: FONT_TITOLI, fontSize: '20px', fontStyle: 'italic', color: '#6b4206' }).setOrigin(0.5),
      );
    }

    const ultima = i === PAGINE_REGOLE.length - 1;
    if (ultima && prova) {
      const invito = creaPillola(scene, cx, cy + 230, `▶  ${t(TESTI.manoDiProva)}`, 24);
      invito.setSize(invito.getBounds().width, 56).setInteractive({ useHandCursor: true });
      invito.on('pointerup', () => {
        radice.destroy();
        prova();
      });
      contenuto.add(invito);
    }
    if (i > 0) contenuto.add(creaBottone(scene, cx - 150, cy + 340, t(TESTI.indietro), () => mostra(i - 1), { larghezza: 240, altezza: 76, dimensioneTesto: 30 }));
    contenuto.add(
      creaBottone(scene, i > 0 ? cx + 150 : cx, cy + 340, t(ultima ? TESTI.siGioca : TESTI.avanti), () => (ultima ? chiudi() : mostra(i + 1)), {
        larghezza: 240,
        altezza: 76,
        dimensioneTesto: 30,
      }),
    );
  };
  mostra(0);
}

export interface AzioniPausa {
  riprendi: () => void;
  regole: () => void;
  menu: () => void;
  /** Lascia la partita: conta come persa (nella sfida e nella prova si torna solo al menu). */
  abbandona: () => void;
}

/**
 * Finestra di pausa: riprendi, rileggi le regole, torna al menu (la partita resta salvata)
 * oppure abbandona, con un secondo tocco di conferma.
 */
export function mostraPausa(scene: Phaser.Scene, azioni: AzioniPausa): void {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const cy = height / 2;
  const radice = scene.add.container(0, 0).setDepth(PROFONDITA_FINESTRA);
  const esegui = (azione: () => void) => (): void => {
    radice.destroy();
    azione();
  };
  radice.add([
    velo(scene),
    creaPannello(scene, cx, cy, 540, 680),
    scene.add.text(cx, cy - 250, t(TESTI.pausa), { fontFamily: FONT_TITOLI, fontSize: '56px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0.5),
    creaBottone(scene, cx, cy - 120, t(TESTI.riprendi), esegui(azioni.riprendi), { larghezza: 360 }),
    creaBottone(scene, cx, cy, t(TESTI.regole), esegui(azioni.regole), { larghezza: 360, altezza: 80, dimensioneTesto: 36 }),
    creaBottone(scene, cx, cy + 110, t(TESTI.menuSalva), esegui(azioni.menu), { larghezza: 360, altezza: 80, dimensioneTesto: 32 }),
  ]);
  // Abbandona: il primo tocco chiede conferma, il secondo esce.
  let conferma = false;
  const etichetta = (): string => t(conferma ? TESTI.confermaAbbandona : TESTI.abbandona);
  radice.add(
    creaInterruttore(scene, cx, cy + 225, 440, etichetta, () => {
      if (!conferma) {
        conferma = true;
        return;
      }
      radice.destroy();
      azioni.abbandona();
    }),
  );
}

/** Fumetto del tutorial, in basso sopra la mano; si chiude toccandolo o con `chiudi()`. */
export function mostraConsiglio(scene: Phaser.Scene, x: number, y: number, w: number, testo: string): Phaser.GameObjects.Container {
  const t = scene.add
    .text(0, 0, testo, { fontFamily: FONT_TITOLI, fontSize: '24px', color: INCHIOSTRO, align: 'center', wordWrap: { width: w - 60 }, lineSpacing: 4 })
    .setOrigin(0.5);
  const h = t.height + 36;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 18);
  g.fillStyle(0xfff6d8, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  g.lineStyle(3, COLORI.oro, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  const c = scene.add.container(x, y, [g, t]).setDepth(PROFONDITA_FINESTRA - 10).setSize(w, h).setAlpha(0);
  c.setInteractive({ useHandCursor: true }).on('pointerup', () => c.destroy());
  scene.tweens.add({ targets: c, alpha: 1, duration: 200 });
  return c;
}

/** Tasto rotondo con un simbolo disegnato dal codice (pausa, lampadina…). */
export function creaTastoTondo(
  scene: Phaser.Scene,
  x: number,
  y: number,
  disegnaIcona: (g: Phaser.GameObjects.Graphics, raggio: number) => void,
  azione: () => void,
  raggio = 28,
): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.45).fillCircle(0, 0, raggio);
  g.lineStyle(2, COLORI.oro, 0.8).strokeCircle(0, 0, raggio);
  disegnaIcona(g, raggio);
  const tasto = scene.add.container(x, y, [g]).setSize(raggio * 2, raggio * 2);
  tasto.setInteractive({ useHandCursor: true }).on('pointerup', azione);
  return tasto;
}

export function iconaPausa(g: Phaser.GameObjects.Graphics, r: number): void {
  const s = r / 28;
  g.fillStyle(0xfdf6e3, 1).fillRect(-10 * s, -11 * s, 7 * s, 22 * s).fillRect(3 * s, -11 * s, 7 * s, 22 * s);
}

export function iconaLampadina(g: Phaser.GameObjects.Graphics, r: number): void {
  const s = r / 28;
  g.fillStyle(0xf2d16b, 1).fillCircle(0, -4 * s, 11 * s);
  g.fillStyle(0xfdf6e3, 1).fillRect(-5 * s, 6 * s, 10 * s, 4 * s).fillRect(-4 * s, 11 * s, 8 * s, 3 * s);
  g.lineStyle(2 * s, 0xfdf6e3, 1).lineBetween(-16 * s, -12 * s, -21 * s, -16 * s).lineBetween(16 * s, -12 * s, 21 * s, -16 * s).lineBetween(0, -19 * s, 0, -24 * s);
}

/** Freccia che torna indietro (↶), per il tasto "Annulla". */
export function iconaAnnulla(g: Phaser.GameObjects.Graphics, r: number): void {
  const s = r / 28;
  g.lineStyle(4 * s, 0xfdf6e3, 1).beginPath().arc(2 * s, 5 * s, 11 * s, 0, Math.PI, true).strokePath();
  g.fillStyle(0xfdf6e3, 1).fillTriangle(-16 * s, 2 * s, -2 * s, 2 * s, -9 * s, 13 * s);
}

/** Pillola cliccabile a larghezza fissa (interruttori del menu): il testo si aggiorna dopo ogni tocco. */
export function creaInterruttore(
  scene: Phaser.Scene,
  x: number,
  y: number,
  larghezza: number,
  testo: () => string,
  azione: () => void,
): Phaser.GameObjects.Container {
  const h = 52;
  const c = scene.add.container(x, y);
  const disegna = (): void => {
    c.removeAll(true);
    const t = scene.add.text(0, 0, testo(), { fontFamily: FONT_TITOLI, fontSize: '24px', fontStyle: 'bold', color: COLORI.testoChiaro }).setOrigin(0.5);
    const w = larghezza;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.5).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(2, COLORI.oro, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    c.add([g, t]);
  };
  disegna();
  c.setSize(larghezza, h);
  c.setInteractive({ useHandCursor: true }).on('pointerup', () => {
    azione();
    disegna();
  });
  return c;
}

const PROFONDITA_ANNUNCIO = 200;
const ANNUNCIO_Y = 96;
const T_ANNUNCIO = 3600;

/**
 * Annuncia in alto gli oggetti appena sbloccati, uno dopo l'altro, sopra a qualsiasi pannello.
 * Toccandolo si chiude prima.
 */
export function annunciaSbloccati(scene: Phaser.Scene, oggetti: readonly Oggetto[]): void {
  const [primo, ...altri] = oggetti;
  if (!primo) return;
  const cx = scene.scale.width / 2;
  const w = 600;
  const h = 112;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 20);
  g.fillStyle(0xfff6d8, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
  g.lineStyle(4, COLORI.oro, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
  const immagine = scene.add.image(-w / 2 + 62, 0, textureOggetto(primo)).setDisplaySize(primo.categoria === 'dorso' ? 56 : 88, 88);
  const titolo = scene.add.text(-w / 2 + 125, -20, t(TESTI.sbloccato), { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'italic', color: '#6b4206' }).setOrigin(0, 0.5);
  const nome = scene.add.text(-w / 2 + 125, 16, t(primo.nome), { fontFamily: FONT_TITOLI, fontSize: '32px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0, 0.5);
  const c = scene.add.container(cx, -h, [g, immagine, titolo, nome]).setDepth(PROFONDITA_ANNUNCIO).setSize(w, h);
  let chiuso = false;
  const chiudi = (): void => {
    if (chiuso) return;
    chiuso = true;
    scene.tweens.add({
      targets: c,
      y: -h,
      duration: 250,
      onComplete: () => {
        c.destroy();
        annunciaSbloccati(scene, altri);
      },
    });
  };
  c.setInteractive({ useHandCursor: true }).on('pointerup', chiudi);
  scene.tweens.add({ targets: c, y: ANNUNCIO_Y, duration: 350, ease: 'Back.easeOut' });
  scene.time.delayedCall(T_ANNUNCIO, chiudi);
}
