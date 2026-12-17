/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione delle finestre (720×1280): dati grafici, non logica */
/**
 * Finestre sopra il gioco: regole, pausa, consigli del tutorial e piccoli tasti rotondi.
 * Ogni finestra è un Container con profondità alta; chi la apre decide cosa fare alla chiusura.
 */
import Phaser from 'phaser';
import { type Carta, SEMI, type Valore } from '@giochi/carte';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, textureCarta } from '@giochi/carte/phaser';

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
  titolo: string;
  testo: string;
  /** Carte da mostrare sotto al testo, nell'ordine. */
  carte?: readonly Carta[];
}

const PAGINE_REGOLE: readonly Pagina[] = [
  {
    titolo: 'Lo scopo',
    testo:
      'Si gioca in due con il mazzo italiano da 40 carte: quattro semi (coppe, denari, spade, bastoni) dall’Asso al Re. Vince chi arriva per primo ai punti della partita (21, o 11 o 31 se lo scegli nel menu), sommando più mani.',
    carte: ASSI,
  },
  {
    titolo: 'Chi prende',
    testo:
      'Uno gioca una carta, l’altro risponde. Prende la carta più forte del seme uscito per primo. Attenzione: nel Tressette la più forte è il 3, poi il 2, poi l’Asso e le figure.',
    carte: ORDINE_PRESA,
  },
  {
    titolo: 'Rispondere al seme',
    testo:
      'Se hai carte del seme uscito devi giocarne una (le altre diventano grigie). Se non ne hai, puoi giocare qualsiasi carta, ma non prendi: non c’è briscola. Qui sotto: esce il 5 di spade, l’Asso di spade prende; il 3 di bastoni no.',
    carte: RISPOSTA,
  },
  {
    titolo: 'I punti',
    testo:
      'Asso: 1 punto. 2, 3, Re, Cavallo e Fante: ⅓ di punto. Le altre carte: niente. Chi fa l’ultima presa guadagna 1 punto in più. In ogni mano ci sono 11 punti.',
    carte: CARTE_CHE_VALGONO,
  },
  {
    titolo: 'La pesca',
    testo:
      'Dopo ogni presa si pesca una carta dal mazzo: prima chi ha preso. La carta pescata si mostra all’avversario, quindi ricordatela! Finito il mazzo si giocano le carte rimaste.',
  },
];

function velo(scene: Phaser.Scene): Phaser.GameObjects.Rectangle {
  const { width, height } = scene.scale;
  // Interattivo: blocca i tocchi sul tavolo sotto la finestra.
  return scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, VELO_ALFA).setInteractive();
}

/** Le regole in cinque pagine, con le carte disegnate. `allaFine` parte quando si chiude. */
export function mostraRegole(scene: Phaser.Scene, allaFine?: () => void): void {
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
        .text(cx, cy - 340, `Come si gioca · ${i + 1}/${PAGINE_REGOLE.length}`, {
          fontFamily: FONT_TITOLI,
          fontSize: '22px',
          fontStyle: 'italic',
          color: '#6b4206',
        })
        .setOrigin(0.5),
    );
    contenuto.add(
      scene.add.text(cx, cy - 290, pagina.titolo, { fontFamily: FONT_TITOLI, fontSize: '50px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0.5),
    );
    contenuto.add(
      scene.add
        .text(cx, cy - 230, pagina.testo, {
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
        scene.add.text(cx, cy + 245, 'più forte  ←                      →  più debole', { fontFamily: FONT_TITOLI, fontSize: '20px', fontStyle: 'italic', color: '#6b4206' }).setOrigin(0.5),
      );
    }

    const ultima = i === PAGINE_REGOLE.length - 1;
    if (i > 0) contenuto.add(creaBottone(scene, cx - 150, cy + 340, 'Indietro', () => mostra(i - 1), { larghezza: 240, altezza: 76, dimensioneTesto: 30 }));
    contenuto.add(
      creaBottone(scene, i > 0 ? cx + 150 : cx, cy + 340, ultima ? 'Si gioca!' : 'Avanti', () => (ultima ? chiudi() : mostra(i + 1)), {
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
    scene.add.text(cx, cy - 190, 'Pausa', { fontFamily: FONT_TITOLI, fontSize: '56px', fontStyle: 'bold', color: ROSSO_TITOLI }).setOrigin(0.5),
    creaBottone(scene, cx, cy - 60, 'Riprendi', esegui(azioni.riprendi), { larghezza: 360 }),
    creaBottone(scene, cx, cy + 60, 'Regole', esegui(azioni.regole), { larghezza: 360, altezza: 80, dimensioneTesto: 36 }),
    creaBottone(scene, cx, cy + 170, 'Menu', esegui(azioni.menu), { larghezza: 360, altezza: 80, dimensioneTesto: 36 }),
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
