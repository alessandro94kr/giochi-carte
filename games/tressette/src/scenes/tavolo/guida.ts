/* eslint-disable ts-patterns/no-magic-numbers -- coordinate del fumetto della guida (720×1280): dati grafici, non logica */
/**
 * Mano di prova guidata: l'avversario spiega il gioco in un riquadro con il suo ritratto,
 * e si prosegue toccando "Avanti". Solo disegno: la scena decide quando e cosa dire.
 */
import type Phaser from 'phaser';
import { type Personaggio, t } from '@giochi/carte';
import { FONT_TITOLI, creaBottone, creaPannello } from '@giochi/carte/phaser';
import { TEXTURE } from '../risorse';
import { GUIDA, TESTI } from '../../testi';

const PROFONDITA = 45;
const LARGHEZZA = 660;
const LATO_RITRATTO = 104;
const LARGHEZZA_TESTO = 470;
const MARGINE = 34;
const ALTEZZA_BOTTONE = 64;
const INCHIOSTRO = '#2b1d12';
const ROSSO = '#8e1f1f';

/**
 * Riquadro con ritratto e testo, centrato in verticale su `y`. Blocca i tocchi sul tavolo
 * finché non si preme "Avanti"; la promessa si risolve alla chiusura.
 */
export function mostraGuida(scene: Phaser.Scene, chi: Personaggio, testo: string, y: number): Promise<void> {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const sinistra = cx - LARGHEZZA / 2;
  const scritta = scene.add
    .text(sinistra + MARGINE + LATO_RITRATTO + 24, 0, testo, {
      fontFamily: FONT_TITOLI,
      fontSize: '25px',
      color: INCHIOSTRO,
      wordWrap: { width: LARGHEZZA_TESTO },
      lineSpacing: 5,
    })
    .setOrigin(0, 0);
  const altezza = Math.max(LATO_RITRATTO, scritta.height) + MARGINE * 2 + ALTEZZA_BOTTONE + 10;
  const alto = y - altezza / 2;
  scritta.setY(alto + MARGINE);

  return new Promise((fine) => {
    const radice = scene.add.container(0, 0).setDepth(PROFONDITA);
    const chiudi = (): void => {
      radice.destroy();
      fine();
    };
    // Trasparente ma interattivo: niente tocchi sulle carte mentre si legge.
    const blocco = scene.add.rectangle(cx, height / 2, width, height, 0x000000, 0.12).setInteractive();
    radice.add([
      blocco,
      creaPannello(scene, cx, y, LARGHEZZA, altezza),
      scene.add.circle(sinistra + MARGINE + LATO_RITRATTO / 2 + 3, alto + MARGINE + LATO_RITRATTO / 2 + 5, LATO_RITRATTO / 2, 0x000000, 0.3),
      scene.add
        .image(sinistra + MARGINE + LATO_RITRATTO / 2, alto + MARGINE + LATO_RITRATTO / 2, TEXTURE.ritratto(chi.id))
        .setDisplaySize(LATO_RITRATTO, LATO_RITRATTO),
      scritta,
      creaBottone(scene, cx + LARGHEZZA / 2 - MARGINE - 110, alto + altezza - MARGINE - ALTEZZA_BOTTONE / 2 + 4, t(TESTI.avanti), chiudi, {
        larghezza: 200,
        altezza: ALTEZZA_BOTTONE,
        dimensioneTesto: 30,
      }),
    ]);
    radice.setAlpha(0);
    scene.tweens.add({ targets: radice, alpha: 1, duration: 180 });
  });
}

export interface FineGuida {
  chi: Personaggio;
  punti: readonly [number, number];
  obiettivo: number;
  gioca: () => void;
  menu: () => void;
}

/** Fine della mano di prova: punti fatti e invito a giocare una partita vera. */
export function pannelloFineGuida(scene: Phaser.Scene, r: FineGuida): void {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const cy = height / 2 + 20;
  scene.add.rectangle(cx, height / 2, width, height, 0x000000, 0.5).setInteractive().setDepth(PROFONDITA);
  const pannello = scene.add.container(0, 0).setDepth(PROFONDITA + 1);
  pannello.add([
    creaPannello(scene, cx, cy, 600, 640),
    scene.add.image(cx, cy - 320, TEXTURE.ritratto(r.chi.id)).setDisplaySize(140, 140),
    scene.add.text(cx, cy - 200, t(GUIDA.titoloFine), { fontFamily: FONT_TITOLI, fontSize: '60px', fontStyle: 'bold', color: ROSSO }).setOrigin(0.5),
    scene.add
      .text(cx, cy - 30, t(GUIDA.fine(r.punti[0], r.punti[1], r.obiettivo)), {
        fontFamily: FONT_TITOLI,
        fontSize: '28px',
        color: INCHIOSTRO,
        align: 'center',
        wordWrap: { width: 500 },
        lineSpacing: 6,
      })
      .setOrigin(0.5),
    creaBottone(scene, cx, cy + 160, t(TESTI.gioca), r.gioca, { larghezza: 360, altezza: 84, dimensioneTesto: 40 }),
    creaBottone(scene, cx, cy + 258, t(TESTI.menu), r.menu, { larghezza: 360, altezza: 70, dimensioneTesto: 32 }),
  ]);
}
