import type Phaser from 'phaser';
import { PERSONAGGI, type StileFigure, lingua } from '@giochi/carte';
import { caricaSvg, caricaTextureCarte, impostaStileFigure, creaTextureTovaglia, svgBicchiere, svgTazzina } from '@giochi/carte/phaser';

/** Chiavi delle texture disegnate dal codice, create una volta sola all'avvio. */
export const TEXTURE = {
  tovaglia: 'tovaglia',
  tazzina: 'tazzina',
  bicchiere: 'bicchiere',
  ritratto: (id: string): string => `ritratto-${id}`,
} as const;

const LATO_DECORAZIONE = 120;
const LATO_RITRATTO = 200;
const RISOLUZIONE_RITRATTO = 1;

/**
 * In italiano le figure restano 8, 9, 10 come nel mazzo napoletano; nelle altre lingue
 * diventano J, Kn, K, che chi non conosce le carte italiane legge al volo.
 */
export function stileFigure(): StileFigure {
  return lingua() === 'it' ? 'numeri' : 'lettere';
}

/** Allinea le figure alla lingua corrente (dopo il caricamento dei salvataggi o un cambio di lingua). */
export function aggiornaFigure(scene: Phaser.Scene): Promise<void> {
  return impostaStileFigure(scene, stileFigure());
}

/** Prepara carte, tovaglia, decorazioni e ritratti degli avversari. */
export async function caricaRisorse(scene: Phaser.Scene): Promise<void> {
  const { width, height } = scene.scale;
  creaTextureTovaglia(scene, TEXTURE.tovaglia, width, height);
  await Promise.all([
    caricaTextureCarte(scene, stileFigure()),
    caricaSvg(scene, TEXTURE.tazzina, svgTazzina(), LATO_DECORAZIONE, LATO_DECORAZIONE),
    caricaSvg(scene, TEXTURE.bicchiere, svgBicchiere(), LATO_DECORAZIONE, LATO_DECORAZIONE),
    ...PERSONAGGI.map((p) =>
      caricaSvg(scene, TEXTURE.ritratto(p.id), p.ritratto(), LATO_RITRATTO, LATO_RITRATTO, RISOLUZIONE_RITRATTO),
    ),
  ]);
}
