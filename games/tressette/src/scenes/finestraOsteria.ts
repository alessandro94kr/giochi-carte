/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione della finestra (720×1280): dati grafici, non logica */
/**
 * "La tua osteria": tutti gli oggetti della collezione, divisi per categoria.
 * Quelli sbloccati si scelgono con un tocco; quelli bloccati dicono come si ottengono.
 */
import type Phaser from 'phaser';
import { t } from '@giochi/carte';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, suoni } from '@giochi/carte/phaser';
import { CATEGORIE, type Oggetto, oggettiDi, posseduto, scegli, scelto } from '../collezione';
import { TESTI } from '../testi';
import { textureOggetto } from './decorazioni';
import { stato } from './stato';

const PROFONDITA = 100;
const INCHIOSTRO = '#2b1d12';
const ROSSO = '#8e1f1f';
const MARRONE = '#6b4206';
const GRIGIO_BLOCCATO = 0x3a3a3a;

const PRIMA_SEZIONE = 196;
const ALTEZZA_SEZIONE = 245;
const PASSO_COLONNE = 156;
const CASELLA = { w: 146, h: 196 };

/** Apre la finestra; `allaFine` parte quando si chiude (per ridisegnare il menu). */
export function mostraOsteria(scene: Phaser.Scene, allaFine: () => void): void {
  const { width, height } = scene.scale;
  const cx = width / 2;
  const radice = scene.add.container(0, 0).setDepth(PROFONDITA);
  radice.add(scene.add.rectangle(cx, height / 2, width, height, 0x000000, 0.6).setInteractive());
  radice.add(creaPannello(scene, cx, height / 2, 690, 1230));
  radice.add(scene.add.text(cx, 82, t(TESTI.titoloOsteria), { fontFamily: FONT_TITOLI, fontSize: '50px', fontStyle: 'bold', color: ROSSO }).setOrigin(0.5));
  radice.add(scene.add.text(cx, 132, t(TESTI.spiegaOsteria), { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'italic', color: MARRONE }).setOrigin(0.5));
  const caselle = scene.add.container(0, 0);
  radice.add(caselle);
  stato.aggiorna((p) => ({ ...p, novitaCollezione: false }));

  const disegna = (): void => {
    caselle.removeAll(true);
    CATEGORIE.forEach((categoria, i) => {
      const alto = PRIMA_SEZIONE + i * ALTEZZA_SEZIONE;
      caselle.add(
        scene.add.text(52, alto, t(TESTI.categorie[categoria]), { fontFamily: FONT_TITOLI, fontSize: '26px', fontStyle: 'bold', color: INCHIOSTRO }).setOrigin(0, 0.5),
      );
      const oggetti = oggettiDi(categoria);
      const sinistra = cx - ((oggetti.length - 1) * PASSO_COLONNE) / 2;
      oggetti.forEach((o, j) => caselle.add(casella(scene, sinistra + j * PASSO_COLONNE, alto + 22 + CASELLA.h / 2, o, disegna)));
    });
  };
  disegna();

  radice.add(
    creaBottone(scene, cx, 1196, t(TESTI.fatto), () => {
      radice.destroy();
      allaFine();
    }, { larghezza: 300, altezza: 72, dimensioneTesto: 34 }),
  );
}

/** Una casella: anteprima, nome e stato (in tavola, da scegliere o come si sblocca). */
function casella(scene: Phaser.Scene, x: number, y: number, o: Oggetto, ridisegna: () => void): Phaser.GameObjects.Container {
  const p = stato.progressi;
  const mio = posseduto(p, o);
  const inUso = scelto(p, o.categoria).id === o.id;
  const { w, h } = CASELLA;

  const fondo = scene.add.graphics();
  fondo.fillStyle(inUso ? 0xfff1c4 : 0xf4e8c8, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
  fondo.lineStyle(inUso ? 5 : 2, inUso ? COLORI.oro : 0xc9b48a, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);

  const anteprima = scene.add.image(0, -h / 2 + 62, textureOggetto(o));
  if (o.categoria === 'tovaglia') anteprima.setDisplaySize(110, 92);
  else if (o.categoria === 'dorso') anteprima.setDisplaySize(62, 98);
  else anteprima.setDisplaySize(100, 100);

  const nome = scene.add
    .text(0, 18, t(o.nome), { fontFamily: FONT_TITOLI, fontSize: '17px', fontStyle: 'bold', color: INCHIOSTRO, align: 'center', wordWrap: { width: w - 8 } })
    .setOrigin(0.5, 0);
  const parti: Phaser.GameObjects.GameObject[] = [fondo, anteprima, nome];

  if (!mio) {
    anteprima.setTint(GRIGIO_BLOCCATO).setAlpha(0.55);
    parti.push(scene.add.text(0, -h / 2 + 62, '🔒', { fontSize: '40px' }).setOrigin(0.5));
    parti.push(
      scene.add
        .text(0, 62, o.come ? t(o.come) : '', { fontFamily: FONT_TITOLI, fontSize: '15px', fontStyle: 'italic', color: MARRONE, align: 'center', wordWrap: { width: w - 14 } })
        .setOrigin(0.5, 0),
    );
  } else if (inUso) {
    parti.push(scene.add.text(0, 74, `✓ ${t(TESTI.inUso)}`, { fontFamily: FONT_TITOLI, fontSize: '17px', fontStyle: 'bold', color: '#2f6b3a' }).setOrigin(0.5));
  }

  const c = scene.add.container(x, y, parti).setSize(w, h);
  if (mio && !inUso) {
    c.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      suoni.carta();
      stato.aggiorna((x) => scegli(x, o.id));
      ridisegna();
    });
  }
  return c;
}
