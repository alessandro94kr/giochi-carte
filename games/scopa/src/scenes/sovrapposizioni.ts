/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione delle finestre (720×1280): dati grafici, non logica */
/**
 * Finestre sopra il gioco: regole, pausa, consigli del tutorial e piccoli tasti rotondi.
 * Ogni finestra è un Container con profondità alta; chi la apre decide cosa fare alla chiusura.
 */
import Phaser from 'phaser';
import { type Carta, SEMI, type Valore, t } from '@giochi/carte';
import { PAGINE_REGOLE as TESTI_REGOLE, TESTI } from '../testi';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, creaPillola, textureCarta } from '@giochi/carte/phaser';

const PROFONDITA_FINESTRA = 100;
const VELO_ALFA = 0.6;
const INCHIOSTRO = '#2b1d12';
const ROSSO_TITOLI = '#8e1f1f';

const carta = (valore: Valore, seme: Carta['seme']): Carta => ({ seme, valore });

interface Pagina {
  /** Carte da mostrare sotto al testo, nell'ordine. */
  carte?: readonly Carta[];
  /** Riga sotto le carte (es. "7 → 3 + 4"). */
  didascalia?: string;
}

/** Illustrazioni delle pagine delle regole (i testi sono in testi.ts). */
const ILLUSTRAZIONI: readonly Pagina[] = [
  { carte: SEMI.map((seme) => carta(1, seme)) },
  { carte: [carta(5, 'spade'), carta(5, 'coppe')], didascalia: '5  →  5' },
  { carte: [carta(7, 'bastoni'), carta(3, 'coppe'), carta(4, 'denari')], didascalia: '7  →  3 + 4' },
  { carte: [carta(6, 'coppe'), carta(2, 'spade'), carta(4, 'bastoni')], didascalia: '6  →  2 + 4  =  scopa!' },
  { carte: [carta(7, 'denari'), carta(2, 'denari'), carta(9, 'denari')] },
  { carte: SEMI.map((seme) => carta(7, seme)) },
];
const PAGINE_REGOLE = TESTI_REGOLE.map((testi, i) => ({ ...testi, ...ILLUSTRAZIONI[i] }));
const CARTE_GRANDI = 4;

function velo(scene: Phaser.Scene): Phaser.GameObjects.Rectangle {
  const { width, height } = scene.scale;
  // Interattivo: blocca i tocchi sul tavolo sotto la finestra.
  return scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, VELO_ALFA).setInteractive();
}

/**
 * Le regole in sei pagine, con le carte disegnate. `allaFine` parte quando si chiude;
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
        .text(cx, cy - 240, t(pagina.testo), {
          fontFamily: FONT_TITOLI,
          fontSize: '26px',
          color: INCHIOSTRO,
          align: 'center',
          wordWrap: { width: 540 },
          lineSpacing: 6,
        })
        .setOrigin(0.5, 0),
    );
    const carte = pagina.carte ?? [];
    const passoCarte = carte.length <= CARTE_GRANDI ? 130 : 90;
    carte.forEach((c, k) => {
      const x = cx - ((carte.length - 1) * passoCarte) / 2 + k * passoCarte;
      contenuto.add(scene.add.image(x, cy + 140, textureCarta(c)).setDisplaySize(120, 192));
    });
    if (pagina.didascalia) {
      contenuto.add(
        scene.add.text(cx, cy + 262, pagina.didascalia, { fontFamily: FONT_TITOLI, fontSize: '30px', fontStyle: 'bold', color: '#6b4206' }).setOrigin(0.5),
      );
    }

    const ultima = i === PAGINE_REGOLE.length - 1;
    if (ultima && prova) {
      const invito = creaPillola(scene, cx, cy + 262, `▶  ${t(TESTI.manoDiProva)}`, 24);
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
}

/** Finestra di pausa: riprendi, rileggi le regole o torna al menu (la partita resta salvata). */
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
    creaPannello(scene, cx, cy, 520, 560),
    scene.add.text(cx, cy - 190, t(TESTI.pausa), { fontFamily: FONT_TITOLI, fontSize: '56px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0.5),
    creaBottone(scene, cx, cy - 60, t(TESTI.riprendi), esegui(azioni.riprendi), { larghezza: 360 }),
    creaBottone(scene, cx, cy + 60, t(TESTI.regole), esegui(azioni.regole), { larghezza: 360, altezza: 80, dimensioneTesto: 36 }),
    creaBottone(scene, cx, cy + 170, t(TESTI.menu), esegui(azioni.menu), { larghezza: 360, altezza: 80, dimensioneTesto: 36 }),
  ]);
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
