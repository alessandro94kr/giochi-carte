/* eslint-disable ts-patterns/no-magic-numbers -- coordinate dei pannelli finali (720×1280): dati grafici, non logica */
/**
 * Pannelli di fine mano, fine partita e fine sfida. Solo disegno: chi li apre
 * decide punteggi, salvataggi e cosa fanno i bottoni.
 */
import type Phaser from 'phaser';
import { type Personaggio, t } from '@giochi/carte';
import { FONT_TITOLI, creaBottone, creaPannello } from '@giochi/carte/phaser';
import { TEXTURE } from '../risorse';
import { TESTI } from '../../testi';

const PROFONDITA_VELO = 40;
const INCHIOSTRO = '#2b1d12';
const ROSSO = '#8e1f1f';
const MARRONE = '#6b4206';

/** Oscura il tavolo e blocca i tocchi sotto il pannello. */
function velo(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5).setInteractive().setDepth(PROFONDITA_VELO);
  return scene.add.container(0, 0).setDepth(PROFONDITA_VELO + 1);
}

export interface RiepilogoMano {
  numero: number;
  punti: readonly [number, number];
  totali: readonly [number, number];
  obiettivo: number;
  /** Se nella mano ci sono stati accusi, il riepilogo lo dice. */
  conAccusi: boolean;
  prosegui: () => void;
}

/** Riepilogo di fine smazzata: punti della mano e totale della partita. */
export function pannelloFineMano(scene: Phaser.Scene, r: RiepilogoMano): void {
  const cx = scene.scale.width / 2;
  const cy = scene.scale.height / 2 + 20;
  const pannello = velo(scene);
  const titolo = { fontFamily: FONT_TITOLI, fontSize: '48px', fontStyle: 'bold', color: ROSSO };
  const riga = { fontFamily: FONT_TITOLI, fontSize: '30px', color: INCHIOSTRO };
  const forte = { ...riga, fontStyle: 'bold' };
  pannello.add([
    creaPannello(scene, cx, cy, 560, 480),
    scene.add.text(cx, cy - 170, t(TESTI.fineMano(r.numero)), titolo).setOrigin(0.5),
    scene.add.text(cx - 200, cy - 90, t(TESTI.questaMano), riga).setOrigin(0, 0.5),
    scene.add.text(cx + 200, cy - 90, `${r.punti[0]} – ${r.punti[1]}`, forte).setOrigin(1, 0.5),
    scene.add.text(cx - 200, cy - 30, t(TESTI.partita), riga).setOrigin(0, 0.5),
    scene.add.text(cx + 200, cy - 30, `${r.totali[0]} – ${r.totali[1]}`, { ...forte, fontSize: '40px', color: ROSSO }).setOrigin(1, 0.5),
    scene.add.text(cx, cy + 40, (r.conAccusi ? `${t(TESTI.accusiCompresi)} · ` : '') + t(TESTI.siVinceA(r.obiettivo)), { ...riga, fontSize: '24px', fontStyle: 'italic', color: MARRONE }).setOrigin(0.5),
    creaBottone(scene, cx, cy + 140, t(TESTI.prossimaMano), r.prosegui, { larghezza: 360 }),
  ]);
}

export interface RiepilogoPartita {
  hoVinto: boolean;
  totali: readonly [number, number];
  avversario: Personaggio;
  /** La battuta dell'avversario sul risultato. */
  frase: string;
  /** Nuovo avversario sbloccato o serie di vittorie; vuoto se niente. */
  novita: string;
  rivincita: () => void;
  menu: () => void;
}

export function pannelloFinePartita(scene: Phaser.Scene, r: RiepilogoPartita): void {
  const cx = scene.scale.width / 2;
  const cy = scene.scale.height / 2 + 20;
  const esito = r.hoVinto ? { testo: t(TESTI.haiVinto), colore: '#2f6b3a' } : { testo: t(TESTI.haiPerso), colore: '#b3261e' };
  const numero = { fontFamily: FONT_TITOLI, fontSize: '96px', fontStyle: 'bold', color: INCHIOSTRO };
  const etichetta = { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'bold', color: MARRONE };
  const pannello = velo(scene);
  pannello.add([
    creaPannello(scene, cx, cy, 600, 680),
    scene.add.image(cx, cy - 340, TEXTURE.ritratto(r.avversario.id)).setDisplaySize(140, 140),
    scene.add.text(cx, cy - 220, esito.testo, { fontFamily: FONT_TITOLI, fontSize: '64px', fontStyle: 'bold', color: esito.colore }).setOrigin(0.5),
    scene.add.text(cx - 110, cy - 110, `${r.totali[0]}`, numero).setOrigin(0.5),
    scene.add.text(cx + 110, cy - 110, `${r.totali[1]}`, numero).setOrigin(0.5),
    scene.add.text(cx, cy - 110, '–', { ...numero, fontSize: '64px' }).setOrigin(0.5),
    scene.add.text(cx - 110, cy - 40, t(TESTI.tu), etichetta).setOrigin(0.5),
    scene.add.text(cx + 110, cy - 40, t(r.avversario.breve), etichetta).setOrigin(0.5),
    scene.add
      .text(cx, cy + 25, `«${r.frase}»`, { fontFamily: FONT_TITOLI, fontSize: '26px', fontStyle: 'italic', color: INCHIOSTRO, align: 'center', wordWrap: { width: 500 } })
      .setOrigin(0.5),
  ]);
  if (r.novita) {
    pannello.add(scene.add.text(cx, cy + 95, r.novita, { fontFamily: FONT_TITOLI, fontSize: '28px', fontStyle: 'bold', color: '#c27c0e' }).setOrigin(0.5));
  }
  pannello.add([
    creaBottone(scene, cx, cy + 180, t(TESTI.rivincita), r.rivincita, { larghezza: 360, altezza: 84, dimensioneTesto: 40 }),
    creaBottone(scene, cx, cy + 280, t(TESTI.menu), r.menu, { larghezza: 360, altezza: 70, dimensioneTesto: 32 }),
  ]);
}

export interface RiepilogoSfida {
  punti: readonly [number, number];
  avversario: Personaggio;
  migliore: number;
  giorniDiFila: number;
  riprova: () => void;
  menu: () => void;
}

/** Fine della sfida del giorno: punti fatti, migliore di oggi e giorni di fila. */
export function pannelloFineSfida(scene: Phaser.Scene, r: RiepilogoSfida): void {
  const cx = scene.scale.width / 2;
  const cy = scene.scale.height / 2 + 20;
  const riga = { fontFamily: FONT_TITOLI, fontSize: '28px', color: INCHIOSTRO, align: 'center' };
  const pannello = velo(scene);
  pannello.add([
    creaPannello(scene, cx, cy, 600, 620),
    scene.add.text(cx, cy - 230, t(TESTI.sfidaDelGiorno), { fontFamily: FONT_TITOLI, fontSize: '50px', fontStyle: 'bold', color: ROSSO }).setOrigin(0.5),
    scene.add.text(cx, cy - 130, `${r.punti[0]} – ${r.punti[1]}`, { fontFamily: FONT_TITOLI, fontSize: '90px', fontStyle: 'bold', color: INCHIOSTRO }).setOrigin(0.5),
    scene.add.text(cx, cy - 60, `${t(TESTI.tu)} · ${t(r.avversario.breve)}`, { ...riga, fontSize: '22px', fontStyle: 'bold', color: MARRONE }).setOrigin(0.5),
    scene.add.text(cx, cy + 10, t(TESTI.miglioreDiOggi(r.migliore)), riga).setOrigin(0.5),
    scene.add.text(cx, cy + 55, t(TESTI.giorniDiFila(r.giorniDiFila)), { ...riga, fontSize: '22px', fontStyle: 'italic', color: MARRONE }).setOrigin(0.5),
    creaBottone(scene, cx, cy + 150, t(TESTI.riprova), r.riprova, { larghezza: 340, altezza: 84, dimensioneTesto: 40 }),
    creaBottone(scene, cx, cy + 245, t(TESTI.menu), r.menu, { larghezza: 340, altezza: 70, dimensioneTesto: 32 }),
  ]);
}
