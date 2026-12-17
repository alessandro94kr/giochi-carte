/* eslint-disable ts-patterns/no-magic-numbers -- coordinate dei pannelli finali (720×1280): dati grafici, non logica */
/**
 * Pannelli di fine mano (con il conteggio voce per voce), fine partita e fine sfida.
 * Solo disegno: chi li apre decide punteggi, salvataggi e cosa fanno i bottoni.
 */
import type Phaser from 'phaser';
import { type Personaggio, type Testo, t } from '@giochi/carte';
import { FONT_TITOLI, creaBottone, creaPannello } from '@giochi/carte/phaser';
import { type Conteggio } from '../../regole/scopa';
import { TEXTURE } from '../risorse';
import { TESTI } from '../../testi';

const PROFONDITA_VELO = 40;
const INCHIOSTRO = '#2b1d12';
const ROSSO = '#8e1f1f';
const MARRONE = '#6b4206';
const VERDE = '#2f6b3a';
const GRIGIO = '#9a8f7c';

/** Oscura il tavolo e blocca i tocchi sotto il pannello. */
function velo(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  const fondo = scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5).setInteractive();
  return scene.add.container(0, 0, [fondo]).setDepth(PROFONDITA_VELO);
}

export interface RiepilogoMano {
  titolo: string;
  conteggio: Conteggio;
  /** Nome corto dell'avversario (colonna di destra). */
  avversario: Testo;
  /** Riga sotto la tabella (totale della partita), vuota se non serve. */
  sotto: string;
  bottone: string;
  prosegui: () => void;
}

type Voce = 'carte' | 'denari' | 'settebello' | 'primiera' | 'scope';

/** Riepilogo di fine mano: carte, denari, settebello, primiera e scope, con chi fa il punto. */
export function pannelloFineMano(scene: Phaser.Scene, r: RiepilogoMano): void {
  const cx = scene.scale.width / 2;
  const cy = scene.scale.height / 2 + 10;
  const radice = velo(scene);
  const c = r.conteggio;
  const colonne = [cx + 95, cx + 215];
  const sinistra = cx - 255;
  radice.add([
    creaPannello(scene, cx, cy, 620, 900),
    scene.add.text(cx, cy - 385, r.titolo, { fontFamily: FONT_TITOLI, fontSize: '46px', fontStyle: 'bold', color: ROSSO }).setOrigin(0.5),
    scene.add.text(colonne[0]!, cy - 315, t(TESTI.tu), { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'bold', color: MARRONE }).setOrigin(0.5),
    scene.add.text(colonne[1]!, cy - 315, t(r.avversario), { fontFamily: FONT_TITOLI, fontSize: r.avversario.it.length > 8 ? '15px' : '22px', fontStyle: 'bold', color: MARRONE }).setOrigin(0.5),
  ]);

  const settebello = (g: 0 | 1): string => (c.settebello === g ? '✓' : '–');
  const valori: Record<Voce, [string, string]> = {
    carte: [`${c.carte[0]}`, `${c.carte[1]}`],
    denari: [`${c.denari[0]}`, `${c.denari[1]}`],
    settebello: [settebello(0), settebello(1)],
    primiera: [c.primiera[0] || '–', c.primiera[1] || '–'].map(String) as [string, string],
    scope: [`${c.scope[0]}`, `${c.scope[1]}`],
  };
  const punti = (voce: Voce, g: 0 | 1): number => {
    if (voce === 'scope') return c.scope[g];
    return c.punti[voce] === g ? 1 : 0;
  };
  const voci: Voce[] = ['carte', 'denari', 'settebello', 'primiera', 'scope'];
  voci.forEach((voce, i) => {
    const y = cy - 250 + i * 92;
    radice.add([
      scene.add.text(sinistra, y - 12, t(TESTI.voce[voce]), { fontFamily: FONT_TITOLI, fontSize: '30px', fontStyle: 'bold', color: INCHIOSTRO }).setOrigin(0, 0.5),
      scene.add.text(sinistra, y + 20, t(TESTI.spiegaVoce[voce]), { fontFamily: FONT_TITOLI, fontSize: '18px', fontStyle: 'italic', color: MARRONE }).setOrigin(0, 0.5),
    ]);
    ([0, 1] as const).forEach((g) => {
      const p = punti(voce, g);
      const x = colonne[g]!;
      if (p > 0) {
        const alone = scene.add.graphics({ x, y });
        alone.fillStyle(0x3f9b4f, 0.18).fillRoundedRect(-52, -34, 104, 68, 14);
        radice.add(alone);
      }
      radice.add([
        scene.add.text(x, y - 6, valori[voce][g], { fontFamily: FONT_TITOLI, fontSize: '30px', fontStyle: p > 0 ? 'bold' : 'normal', color: p > 0 ? VERDE : GRIGIO }).setOrigin(0.5),
        scene.add.text(x, y + 22, p > 0 ? `+${p}` : '', { fontFamily: FONT_TITOLI, fontSize: '18px', fontStyle: 'bold', color: VERDE }).setOrigin(0.5),
      ]);
    });
  });

  const yTotale = cy + 225;
  const linea = scene.add.graphics();
  linea.lineStyle(2, 0x8a5a12, 0.7).lineBetween(sinistra, yTotale - 40, cx + 265, yTotale - 40);
  radice.add([
    linea,
    scene.add.text(sinistra, yTotale, t(TESTI.voce.totale), { fontFamily: FONT_TITOLI, fontSize: '28px', fontStyle: 'bold', color: ROSSO }).setOrigin(0, 0.5),
    ...([0, 1] as const).map((g) =>
      scene.add.text(colonne[g]!, yTotale, `${c.totale[g]}`, { fontFamily: FONT_TITOLI, fontSize: '44px', fontStyle: 'bold', color: ROSSO }).setOrigin(0.5),
    ),
  ]);
  if (r.sotto) {
    radice.add(scene.add.text(cx, cy + 290, r.sotto, { fontFamily: FONT_TITOLI, fontSize: '24px', fontStyle: 'italic', color: MARRONE, align: 'center' }).setOrigin(0.5));
  }
  radice.add(
    creaBottone(scene, cx, cy + 375, r.bottone, () => {
      radice.destroy();
      r.prosegui();
    }, { larghezza: 380, altezza: 84, dimensioneTesto: 38 }),
  );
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
  const esito = r.hoVinto ? { testo: t(TESTI.haiVinto), colore: VERDE } : { testo: t(TESTI.haiPerso), colore: '#b3261e' };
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
