/**
 * Collegamento della grafica delle carte a Phaser: trasforma gli SVG in texture.
 * Import separato (`@giochi/carte/phaser`) così le regole e i test restano senza Phaser.
 */
import type Phaser from 'phaser';
import { CARTA_H, CARTA_W, svgCarta, svgDorso } from './grafica';
import { type Carta, creaMazzo, idCarta } from './mazzo';

export const TEXTURE_DORSO = 'carta-dorso';

export function textureCarta(c: Carta): string {
  return `carta-${idCarta(c)}`;
}

/** Fattore rispetto alle dimensioni SVG: 1.5 = 300×480 px, nitido anche su telefono. */
const RISOLUZIONE_PREDEFINITA = 1.5;

/**
 * Un SVG disegnato come immagine non vede i font della pagina: le regole @font-face
 * (con il font dentro, in base64) vanno messe nell'SVG stesso.
 */
let cssFontSvg = '';

export function impostaFontSvg(css: string): void {
  cssFontSvg = css;
}

function conFont(svg: string): string {
  if (!cssFontSvg) return svg;
  const fineApertura = svg.indexOf('>', svg.indexOf('<svg')) + 1;
  return `${svg.slice(0, fineApertura)}<defs><style>${cssFontSvg}</style></defs>${svg.slice(fineApertura)}`;
}

function rasterizza(svg: string, risoluzione: number, w = CARTA_W, h = CARTA_H): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([conFont(svg)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * risoluzione);
      canvas.height = Math.round(h * risoluzione);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG non valido'));
    };
    img.src = url;
  });
}

/** Crea le texture delle 40 carte e del dorso (una sola volta per gioco). */
export async function caricaTextureCarte(scene: Phaser.Scene, risoluzione = RISOLUZIONE_PREDEFINITA): Promise<void> {
  const voci: [string, string][] = creaMazzo().map((c) => [textureCarta(c), svgCarta(c)]);
  voci.push([TEXTURE_DORSO, svgDorso()]);
  await Promise.all(
    voci
      .filter(([chiave]) => !scene.textures.exists(chiave))
      .map(async ([chiave, svg]) => scene.textures.addCanvas(chiave, await rasterizza(svg, risoluzione))),
  );
}

/** Crea una texture da un SVG qualsiasi (ritratti, decorazioni), se non esiste già. */
export async function caricaSvg(scene: Phaser.Scene, chiave: string, svg: string, w: number, h: number, risoluzione = RISOLUZIONE_PREDEFINITA): Promise<void> {
  if (scene.textures.exists(chiave)) return;
  scene.textures.addCanvas(chiave, await rasterizza(svg, risoluzione, w, h));
}

export * from './interfaccia';
export * from './suoni';
