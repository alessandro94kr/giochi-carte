/* eslint-disable ts-patterns/no-magic-numbers -- misure, colori e sfumature del disegno: sono dati grafici, non logica */
/**
 * Elementi grafici comuni ai giochi di carte: panno del tavolo, bottoni, pannelli, etichette.
 * Tutto è disegnato dal codice (nessun asset esterno), come le carte.
 */
import type Phaser from 'phaser';
import { suoni } from './suoni';

export const COLORI = {
  pannoChiaro: '#2a7d52',
  pannoScuro: '#0b3a25',
  legnoChiaro: '#8a5a32',
  legnoScuro: '#3e2412',
  oro: 0xe5b53a,
  oroScuro: 0x8a5a12,
  pergamena: 0xfbf3dc,
  inchiostro: 0x2b1d12,
  testoChiaro: '#fdf6e3',
  testoOro: '#f2d16b',
} as const;

/** Gelasio (libera, OFL) ha le stesse misure di Georgia: se non si carica, il ripiego non sposta niente. */
export const FONT_TITOLI = "Gelasio, Georgia, 'Times New Roman', serif";

/** Colore delle bande della tovaglia a quadri (rgba semitrasparente: dove si incrociano è pieno). */
export const BANDE_TOVAGLIA = 'rgba(176,38,30,0.42)';

/** Texture del tavolo da osteria: piano di legno e tovaglia a quadri bianchi e (di solito) rossi. */
export function creaTextureTovaglia(scene: Phaser.Scene, chiave: string, w: number, h: number, bande: string = BANDE_TOVAGLIA): void {
  if (scene.textures.exists(chiave)) return;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Piano di legno (si vede ai bordi).
  const legno = ctx.createLinearGradient(0, 0, w, 0);
  legno.addColorStop(0, '#6e4122');
  legno.addColorStop(0.5, '#9a6236');
  legno.addColorStop(1, '#6e4122');
  ctx.fillStyle = legno;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = '#2e170a';
  Array.from({ length: Math.ceil(w / 9) }, (_, i) => 3 + i * 9).forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 4, h / 3, x - 4, (2 * h) / 3, x, h);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Tovaglia: fondo color panna e bande rosse; dove si incrociano il rosso è pieno.
  const bordo = 22;
  const lato = 48;
  const tw = w - 2 * bordo;
  const th = h - 2 * bordo;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#f3e9d6';
  ctx.fillRect(bordo, bordo, tw, th);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(bordo, bordo, tw, th);
  ctx.clip();
  ctx.fillStyle = bande;
  const righe = Array.from({ length: Math.ceil(th / lato / 2) + 1 }, (_, i) => bordo + i * 2 * lato);
  const colonne = Array.from({ length: Math.ceil(tw / lato / 2) + 1 }, (_, i) => bordo + i * 2 * lato);
  righe.forEach((y) => ctx.fillRect(bordo, y, tw, lato));
  colonne.forEach((x) => ctx.fillRect(x, bordo, lato, th));
  // Trama del tessuto.
  Array.from({ length: Math.floor((w * h) / 40) }).forEach(() => {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(60,20,10,0.06)';
    ctx.fillRect(bordo + Math.random() * tw, bordo + Math.random() * th, 2, 2);
  });
  // Vignettatura: centro più luminoso, bordi in ombra.
  const luce = ctx.createRadialGradient(w / 2, h * 0.48, w * 0.15, w / 2, h / 2, h * 0.7);
  luce.addColorStop(0, 'rgba(255,240,210,0.12)');
  luce.addColorStop(1, 'rgba(30,10,0,0.45)');
  ctx.fillStyle = luce;
  ctx.fillRect(bordo, bordo, tw, th);
  ctx.restore();

  scene.textures.addCanvas(chiave, canvas);
}

/** Tazzina di caffè vista dall'alto, su piattino (SVG 120×120). */
export function svgTazzina(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <ellipse cx="62" cy="64" rx="52" ry="52" fill="rgba(0,0,0,0.25)"/>
  <circle cx="58" cy="58" r="50" fill="#fbfaf6" stroke="#b9b2a4" stroke-width="2"/>
  <circle cx="58" cy="58" r="40" fill="none" stroke="#e4ded2" stroke-width="2"/>
  <rect x="84" y="50" width="26" height="14" rx="7" fill="#fbfaf6" stroke="#9e978a" stroke-width="2"/>
  <circle cx="58" cy="58" r="30" fill="#fbfaf6" stroke="#9e978a" stroke-width="2.5"/>
  <circle cx="58" cy="58" r="24" fill="#4a2a14"/>
  <circle cx="58" cy="58" r="21" fill="#7a4a24"/>
  <ellipse cx="51" cy="51" rx="8" ry="5" fill="#b07a46" opacity="0.7"/>
  <path d="M18,92 L46,62" stroke="#c9c9c9" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="48" cy="60" rx="5" ry="3.5" fill="#c9c9c9" transform="rotate(-45 48 60)"/>
</svg>`;
}

/** Bicchiere di vino rosso visto dall'alto (SVG 120×120). */
export function svgBicchiere(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <circle cx="64" cy="64" r="44" fill="rgba(0,0,0,0.22)"/>
  <circle cx="64" cy="64" r="30" fill="rgba(120,10,30,0.25)"/>
  <circle cx="58" cy="58" r="42" fill="rgba(255,255,255,0.35)" stroke="rgba(120,120,120,0.7)" stroke-width="2.5"/>
  <circle cx="58" cy="58" r="32" fill="#6d0f1f"/>
  <circle cx="58" cy="58" r="32" fill="none" stroke="#9c1c33" stroke-width="3"/>
  <path d="M36,44 Q44,30 62,28" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="4" stroke-linecap="round"/>
</svg>`;
}

/** Texture del tavolo: cornice di legno e panno verde con vignettatura e trama leggera. */
export function creaTexturePanno(scene: Phaser.Scene, chiave: string, w: number, h: number): void {
  if (scene.textures.exists(chiave)) return;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Cornice di legno.
  const legno = ctx.createLinearGradient(0, 0, w, h);
  legno.addColorStop(0, COLORI.legnoChiaro);
  legno.addColorStop(0.5, COLORI.legnoScuro);
  legno.addColorStop(1, COLORI.legnoChiaro);
  ctx.fillStyle = legno;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#1f1008';
  const venature = Array.from({ length: Math.ceil(h / 7) }, (_, i) => 4 + i * 7);
  venature.forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w / 3, y + 3, (2 * w) / 3, y - 3, w, y);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Panno.
  const bordo = 16;
  const panno = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, h * 0.62);
  panno.addColorStop(0, COLORI.pannoChiaro);
  panno.addColorStop(1, COLORI.pannoScuro);
  ctx.fillStyle = panno;
  arrotondato(ctx, bordo, bordo, w - 2 * bordo, h - 2 * bordo, 28);
  ctx.fill();

  // Trama del feltro: puntini chiari e scuri.
  Array.from({ length: Math.floor((w * h) / 60) }).forEach(() => {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(bordo + Math.random() * (w - 2 * bordo), bordo + Math.random() * (h - 2 * bordo), 2, 2);
  });

  // Ombra interna del bordo e cucitura.
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 6;
  arrotondato(ctx, bordo + 2, bordo + 2, w - 2 * bordo - 4, h - 2 * bordo - 4, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,209,107,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  arrotondato(ctx, bordo + 14, bordo + 14, w - 2 * bordo - 28, h - 2 * bordo - 28, 20);
  ctx.stroke();
  ctx.setLineDash([]);

  scene.textures.addCanvas(chiave, canvas);
}

function arrotondato(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export interface OpzioniBottone {
  larghezza?: number;
  altezza?: number;
  dimensioneTesto?: number;
}

/** Bottone dorato con ombra e piccolo effetto alla pressione. */
export function creaBottone(
  scene: Phaser.Scene,
  x: number,
  y: number,
  testo: string,
  azione: () => void,
  { larghezza = 300, altezza = 92, dimensioneTesto = 44 }: OpzioniBottone = {},
): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillRoundedRect(-larghezza / 2 + 4, -altezza / 2 + 8, larghezza, altezza, 24);
  g.fillStyle(COLORI.oroScuro, 1).fillRoundedRect(-larghezza / 2, -altezza / 2 + 6, larghezza, altezza, 24);
  g.fillStyle(COLORI.oro, 1).fillRoundedRect(-larghezza / 2, -altezza / 2, larghezza, altezza, 24);
  g.fillStyle(0xffffff, 0.25).fillRoundedRect(-larghezza / 2 + 10, -altezza / 2 + 6, larghezza - 20, altezza / 3, 16);
  const etichetta = scene.add
    .text(0, 0, testo, { fontFamily: FONT_TITOLI, fontSize: `${dimensioneTesto}px`, fontStyle: 'bold', color: '#3a230d' })
    .setOrigin(0.5);
  const bottone = scene.add.container(x, y, [g, etichetta]).setSize(larghezza, altezza + 6);
  bottone.setInteractive({ useHandCursor: true });
  bottone.on('pointerover', () => bottone.setScale(1.04));
  bottone.on('pointerout', () => bottone.setScale(1));
  bottone.on('pointerdown', () => bottone.setScale(0.97));
  bottone.on('pointerup', () => {
    bottone.setScale(1);
    azione();
  });
  return bottone;
}

/** Pannello color pergamena con cornice dorata, centrato in (x, y). */
export function creaPannello(scene: Phaser.Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 6, -h / 2 + 10, w, h, 28);
  g.fillStyle(COLORI.pergamena, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 28);
  g.lineStyle(4, COLORI.oroScuro, 1).strokeRoundedRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 20);
  g.lineStyle(1.5, COLORI.oro, 1).strokeRoundedRect(-w / 2 + 18, -h / 2 + 18, w - 36, h - 36, 14);
  return g;
}

/** Etichetta a forma di pillola semitrasparente (indicatore del turno, avvisi). */
export function creaPillola(scene: Phaser.Scene, x: number, y: number, testo: string, dimensione = 30): Phaser.GameObjects.Container {
  const t = scene.add
    .text(0, 0, testo, { fontFamily: FONT_TITOLI, fontSize: `${dimensione}px`, fontStyle: 'bold', color: COLORI.testoChiaro })
    .setOrigin(0.5);
  const w = t.width + dimensione * 1.6;
  const h = dimensione * 1.8;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.45).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  g.lineStyle(2, COLORI.oro, 0.8).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  return scene.add.container(x, y, [g, t]);
}

/** Tasto rotondo per togliere e rimettere l'audio; la scelta resta salvata. */
export function creaTastoAudio(scene: Phaser.Scene, x: number, y: number, raggio = 28): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  const disegna = (): void => {
    g.clear();
    g.fillStyle(0x000000, 0.45).fillCircle(0, 0, raggio);
    g.lineStyle(2, COLORI.oro, 0.8).strokeCircle(0, 0, raggio);
    const s = raggio / 28;
    g.fillStyle(0xfdf6e3, 1).fillRect(-14 * s, -6 * s, 8 * s, 12 * s);
    g.fillTriangle(-6 * s, -6 * s, 4 * s, -14 * s, 4 * s, 14 * s).fillTriangle(-6 * s, -6 * s, -6 * s, 6 * s, 4 * s, 14 * s);
    g.lineStyle(3 * s, suoni.silenzioso ? 0xe0574b : 0xfdf6e3, 1);
    if (suoni.silenzioso) {
      g.lineBetween(9 * s, -7 * s, 19 * s, 7 * s).lineBetween(9 * s, 7 * s, 19 * s, -7 * s);
    } else {
      g.beginPath().arc(4 * s, 0, 8 * s, -0.9, 0.9).strokePath();
      g.beginPath().arc(4 * s, 0, 14 * s, -0.9, 0.9).strokePath();
    }
  };
  disegna();
  const tasto = scene.add.container(x, y, [g]).setSize(raggio * 2, raggio * 2);
  tasto.setInteractive({ useHandCursor: true });
  tasto.on('pointerup', () => {
    suoni.sblocca();
    suoni.setMuto(!suoni.muto);
    disegna();
  });
  return tasto;
}
