import type Phaser from 'phaser';
import { PERSONAGGI } from '@giochi/carte';
import { caricaSvg, caricaTextureCarte, creaTextureTovaglia, svgBicchiere, svgTazzina } from '@giochi/carte/phaser';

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

/** Prepara carte, tovaglia, decorazioni e ritratti degli avversari. */
export async function caricaRisorse(scene: Phaser.Scene): Promise<void> {
  const { width, height } = scene.scale;
  creaTextureTovaglia(scene, TEXTURE.tovaglia, width, height);
  await Promise.all([
    caricaTextureCarte(scene),
    caricaSvg(scene, TEXTURE.tazzina, svgTazzina(), LATO_DECORAZIONE, LATO_DECORAZIONE),
    caricaSvg(scene, TEXTURE.bicchiere, svgBicchiere(), LATO_DECORAZIONE, LATO_DECORAZIONE),
    ...PERSONAGGI.map((p) =>
      caricaSvg(scene, TEXTURE.ritratto(p.id), p.ritratto(), LATO_RITRATTO, LATO_RITRATTO, RISOLUZIONE_RITRATTO),
    ),
  ]);
}
