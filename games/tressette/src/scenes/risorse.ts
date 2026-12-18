import type Phaser from 'phaser';
import { PERSONAGGI } from '@giochi/carte';
import { caricaSvg, caricaTextureCarte } from '@giochi/carte/phaser';
import { caricaDecorazioni } from './decorazioni';

/** Chiavi delle texture disegnate dal codice, create una volta sola all'avvio. */
export const TEXTURE = {
  ritratto: (id: string): string => `ritratto-${id}`,
} as const;

const LATO_RITRATTO = 200;
const RISOLUZIONE_RITRATTO = 1;

/** Prepara carte, decorazioni della collezione e ritratti degli avversari. */
export async function caricaRisorse(scene: Phaser.Scene): Promise<void> {
  await Promise.all([
    caricaTextureCarte(scene),
    caricaDecorazioni(scene),
    ...PERSONAGGI.map((p) =>
      caricaSvg(scene, TEXTURE.ritratto(p.id), p.ritratto(), LATO_RITRATTO, LATO_RITRATTO, RISOLUZIONE_RITRATTO),
    ),
  ]);
}
