/**
 * Collegamento della grafica delle carte a Phaser: trasforma gli SVG in texture.
 * Import separato (`@giochi/carte/phaser`) così le regole e i test restano senza Phaser.
 */
import type Phaser from 'phaser';
import { CARTA_H, CARTA_W, type StileFigure, svgCarta, svgDorso } from './grafica';
import { type Carta, creaMazzo, idCarta } from './mazzo';

export const TEXTURE_DORSO = 'carta-dorso';

export function textureCarta(c: Carta): string {
  return `carta-${idCarta(c)}`;
}

/** Fattore rispetto alle dimensioni SVG: 1.5 = 300×480 px, nitido anche su telefono. */
const RISOLUZIONE_PREDEFINITA = 1.5;

function rasterizza(svg: string, risoluzione: number, w = CARTA_W, h = CARTA_H): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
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

const PRIMA_FIGURA = 8;
/** Stile con cui sono state disegnate le figure attuali (null = non ancora create). */
let stileCaricato: StileFigure | null = null;
let risoluzioneCarte = RISOLUZIONE_PREDEFINITA;

/** Crea le texture delle 40 carte e del dorso (una sola volta per gioco). */
export async function caricaTextureCarte(scene: Phaser.Scene, stile: StileFigure = 'numeri', risoluzione = RISOLUZIONE_PREDEFINITA): Promise<void> {
  risoluzioneCarte = risoluzione;
  stileCaricato = stile;
  const voci: [string, string][] = creaMazzo().map((c) => [textureCarta(c), svgCarta(c, stile)]);
  voci.push([TEXTURE_DORSO, svgDorso()]);
  await Promise.all(
    voci
      .filter(([chiave]) => !scene.textures.exists(chiave))
      .map(async ([chiave, svg]) => scene.textures.addCanvas(chiave, await rasterizza(svg, risoluzione))),
  );
}

/** Ridisegna le sole figure (Fante, Cavallo, Re) se cambia lo stile, per esempio cambiando lingua. */
export async function impostaStileFigure(scene: Phaser.Scene, stile: StileFigure): Promise<void> {
  if (stileCaricato === null || stileCaricato === stile) return;
  stileCaricato = stile;
  const figure = creaMazzo().filter((c) => c.valore >= PRIMA_FIGURA);
  const tele = await Promise.all(figure.map((c) => rasterizza(svgCarta(c, stile), risoluzioneCarte)));
  figure.forEach((c, i) => {
    scene.textures.remove(textureCarta(c));
    scene.textures.addCanvas(textureCarta(c), tele[i]!);
  });
}

/** Crea una texture da un SVG qualsiasi (ritratti, decorazioni), se non esiste già. */
export async function caricaSvg(scene: Phaser.Scene, chiave: string, svg: string, w: number, h: number, risoluzione = RISOLUZIONE_PREDEFINITA): Promise<void> {
  if (scene.textures.exists(chiave)) return;
  scene.textures.addCanvas(chiave, await rasterizza(svg, risoluzione, w, h));
}

export * from './interfaccia';
export * from './suoni';
