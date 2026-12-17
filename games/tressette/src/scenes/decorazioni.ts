/* eslint-disable ts-patterns/no-magic-numbers -- disegni SVG, colori e misure delle decorazioni: dati grafici, non logica */
/**
 * Come si disegna ogni oggetto della collezione: colori di tovaglie e dorsi, e le cose da mangiare
 * e da bere viste dall'alto (SVG 120×120, come tazzina e bicchiere di @giochi/carte).
 */
import type Phaser from 'phaser';
import { CARTA_H, CARTA_W, type ColoriDorso, svgDorso } from '@giochi/carte';
import { caricaSvg, creaTextureTovaglia, svgBicchiere, svgTazzina } from '@giochi/carte/phaser';
import { type Categoria, OGGETTI, type Oggetto, scelto } from '../collezione';
import { type Progressi } from '../progressi';

/** Bande delle tovaglie a quadri. */
const BANDE: { [id: string]: string } = {
  'tovaglia-rossa': 'rgba(176,38,30,0.42)',
  'tovaglia-blu': 'rgba(30,72,160,0.42)',
  'tovaglia-verde': 'rgba(30,118,58,0.42)',
  'tovaglia-gialla': 'rgba(214,150,16,0.5)',
};

const DORSI: { [id: string]: ColoriDorso } = {
  'dorso-rosso': { fondo: '#8e1f1f', scuro: '#5c1212' },
  'dorso-blu': { fondo: '#1f3f8e', scuro: '#12245c' },
  'dorso-verde': { fondo: '#1f6e3a', scuro: '#0f3d1f' },
  'dorso-nero': { fondo: '#2c2c2c', scuro: '#111111' },
};

const SVG = (corpo: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">${corpo}</svg>`;

/** Panino lungo aperto, con la salsiccia alla brace e qualche friariello. */
function svgPanino(): string {
  return SVG(`
  <g transform="rotate(-35 60 60)">
    <ellipse cx="64" cy="66" rx="56" ry="24" fill="rgba(0,0,0,0.25)"/>
    <ellipse cx="60" cy="60" rx="55" ry="23" fill="#c98a3e" stroke="#7a4a1c" stroke-width="2.5"/>
    <ellipse cx="60" cy="60" rx="48" ry="16" fill="#f2deb0"/>
    <path d="M18,62 Q30,52 40,62 Q50,70 60,58 Q72,50 82,62 Q92,70 102,58" fill="none" stroke="#3f7a2a" stroke-width="7" stroke-linecap="round"/>
    <rect x="16" y="51" width="88" height="17" rx="8.5" fill="#8a3b22" stroke="#4e1c0e" stroke-width="2"/>
    <path d="M30,53 L26,66 M46,53 L42,66 M62,53 L58,66 M78,53 L74,66 M94,53 L90,66" stroke="#3a140a" stroke-width="3" stroke-linecap="round"/>
    <path d="M22,55 Q60,48 98,55" fill="none" stroke="rgba(255,210,170,0.45)" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M16,46 Q60,30 104,46" fill="none" stroke="#e0a85a" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
  </g>`);
}

const TARALLO = (x: number, y: number): string => `
  <circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#7a5426" stroke-width="10.5"/>
  <circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#d9a75e" stroke-width="8"/>
  <circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#f0cc8a" stroke-width="2.5" stroke-dasharray="4 5"/>
  <circle cx="${x - 5}" cy="${y - 9}" r="1.4" fill="#5a3a1a"/><circle cx="${x + 9}" cy="${y + 4}" r="1.4" fill="#5a3a1a"/>`;

/** Piattino di taralli. */
function svgTaralli(): string {
  return SVG(`
  <circle cx="64" cy="64" r="52" fill="rgba(0,0,0,0.25)"/>
  <circle cx="60" cy="60" r="50" fill="#fbfaf6" stroke="#b9b2a4" stroke-width="2"/>
  <circle cx="60" cy="60" r="40" fill="none" stroke="#2f5f9e" stroke-width="2.5"/>
  ${TARALLO(42, 46)}${TARALLO(77, 44)}${TARALLO(45, 80)}${TARALLO(78, 78)}${TARALLO(61, 62)}`);
}

/** Cannolo siciliano su piattino: ricotta, gocce di cioccolato, ciliegia candita e pistacchio. */
function svgCannolo(): string {
  return SVG(`
  <circle cx="64" cy="64" r="52" fill="rgba(0,0,0,0.25)"/>
  <circle cx="60" cy="60" r="50" fill="#fbfaf6" stroke="#b9b2a4" stroke-width="2"/>
  <circle cx="60" cy="60" r="40" fill="none" stroke="#e4ded2" stroke-width="2"/>
  <g transform="rotate(-30 60 60)">
    <rect x="22" y="47" width="76" height="26" rx="12" fill="#b9732e" stroke="#6b3a12" stroke-width="2"/>
    <path d="M30,50 Q34,60 30,70 M42,48 Q46,60 42,72 M54,48 Q58,60 54,72 M66,48 Q70,60 66,72 M78,48 Q82,60 78,72 M90,50 Q94,60 90,70" fill="none" stroke="#8a4f1c" stroke-width="2"/>
    <ellipse cx="22" cy="60" rx="9" ry="14" fill="#fdf8ec" stroke="#d8cfbd" stroke-width="1.5"/>
    <ellipse cx="98" cy="60" rx="9" ry="14" fill="#fdf8ec" stroke="#d8cfbd" stroke-width="1.5"/>
    <circle cx="20" cy="56" r="1.8" fill="#3a2414"/><circle cx="24" cy="64" r="1.8" fill="#3a2414"/>
    <circle cx="96" cy="64" r="1.8" fill="#3a2414"/><circle cx="100" cy="55" r="1.8" fill="#3a2414"/>
    <circle cx="14" cy="60" r="4.5" fill="#c4161c"/><circle cx="106" cy="60" r="3.5" fill="#7fae3a"/>
  </g>
  <circle cx="44" cy="84" r="1.5" fill="#fff"/><circle cx="76" cy="34" r="1.5" fill="#fff"/><circle cx="82" cy="78" r="1.2" fill="#fff"/>`);
}

/** Boccale di birra visto dall'alto: schiuma e manico. */
function svgBirra(): string {
  return SVG(`
  <circle cx="64" cy="64" r="44" fill="rgba(0,0,0,0.22)"/>
  <rect x="92" y="48" width="22" height="22" rx="8" fill="none" stroke="rgba(200,200,200,0.85)" stroke-width="6"/>
  <circle cx="58" cy="58" r="42" fill="rgba(255,255,255,0.4)" stroke="rgba(130,130,130,0.75)" stroke-width="2.5"/>
  <circle cx="58" cy="58" r="34" fill="#e0a21c"/>
  <circle cx="58" cy="58" r="30" fill="#fbf4e0"/>
  <circle cx="48" cy="50" r="6" fill="#fffdf6"/><circle cx="66" cy="66" r="8" fill="#fffdf6"/><circle cx="64" cy="46" r="4" fill="#fffdf6"/>
  <circle cx="46" cy="68" r="4.5" fill="#fffdf6"/><circle cx="72" cy="54" r="3" fill="#f1e6c8"/><circle cx="54" cy="60" r="2.5" fill="#f1e6c8"/>
  <path d="M34,40 Q42,28 58,26" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="4" stroke-linecap="round"/>`);
}

/** Bicchierino di limoncello ghiacciato con un limone accanto. */
function svgLimoncello(): string {
  return SVG(`
  <ellipse cx="82" cy="86" rx="28" ry="20" fill="rgba(0,0,0,0.2)"/>
  <ellipse cx="78" cy="82" rx="28" ry="20" fill="#f3d21f" stroke="#b8960a" stroke-width="2.5"/>
  <ellipse cx="72" cy="76" rx="9" ry="5" fill="#fff3a0" opacity="0.8"/>
  <path d="M104,78 Q112,74 112,66" fill="none" stroke="#5b8a2a" stroke-width="3" stroke-linecap="round"/>
  <path d="M108,70 Q120,62 116,52 Q106,58 108,70 Z" fill="#6aa232" stroke="#3f6a1a" stroke-width="1.5"/>
  <circle cx="44" cy="46" r="30" fill="rgba(0,0,0,0.22)"/>
  <circle cx="40" cy="42" r="29" fill="rgba(255,255,255,0.45)" stroke="rgba(130,130,130,0.75)" stroke-width="2.5"/>
  <circle cx="40" cy="42" r="21" fill="#f5e15a"/>
  <circle cx="40" cy="42" r="21" fill="none" stroke="#e8c815" stroke-width="3"/>
  <path d="M24,32 Q30,22 42,21" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="3.5" stroke-linecap="round"/>`);
}

/** Fiasco di vino coricato, con la paglia intrecciata. */
function svgFiasco(): string {
  return SVG(`
  <g transform="rotate(-40 60 60)">
    <ellipse cx="66" cy="66" rx="46" ry="30" fill="rgba(0,0,0,0.22)"/>
    <rect x="72" y="52" width="38" height="16" rx="5" fill="#2f5a2a" stroke="#183018" stroke-width="2"/>
    <rect x="104" y="50" width="10" height="20" rx="3" fill="#c4161c"/>
    <ellipse cx="48" cy="60" rx="38" ry="34" fill="#2f5a2a" stroke="#183018" stroke-width="2.5"/>
    <ellipse cx="40" cy="60" rx="32" ry="33" fill="#d8b46a" stroke="#8a6a2a" stroke-width="2"/>
    <path d="M14,44 Q40,38 66,44 M12,56 Q40,50 70,56 M12,68 Q40,62 70,68 M16,80 Q40,74 66,80" fill="none" stroke="#a7833e" stroke-width="2.5"/>
    <path d="M24,30 L22,90 M36,28 L34,92 M48,28 L48,92 M60,32 L60,88" stroke="#b8944e" stroke-width="1.5"/>
    <path d="M60,40 Q76,34 80,52" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" stroke-linecap="round"/>
  </g>`);
}

/** Disegni delle cose da mangiare e da bere. */
const SVG_OGGETTI: { [id: string]: () => string } = {
  caffe: svgTazzina,
  panino: svgPanino,
  taralli: svgTaralli,
  cannolo: svgCannolo,
  vino: svgBicchiere,
  birra: svgBirra,
  limoncello: svgLimoncello,
  fiasco: svgFiasco,
};

const LATO_DECORAZIONE = 120;
const ANTEPRIMA_TOVAGLIA = { w: 240, h: 200 };

/** Chiave della texture di un oggetto, così com'è disegnato sul tavolo o nell'anteprima. */
export function textureOggetto(o: Oggetto): string {
  return o.categoria === 'tovaglia' ? `${o.id}-anteprima` : `decorazione-${o.id}`;
}

/** Texture delle decorazioni, dei dorsi e delle anteprime delle tovaglie (all'avvio). */
export async function caricaDecorazioni(scene: Phaser.Scene): Promise<void> {
  OGGETTI.filter((o) => o.categoria === 'tovaglia').forEach((o) =>
    creaTextureTovaglia(scene, textureOggetto(o), ANTEPRIMA_TOVAGLIA.w, ANTEPRIMA_TOVAGLIA.h, BANDE[o.id]),
  );
  await Promise.all(
    OGGETTI.filter((o) => o.categoria !== 'tovaglia').map((o) =>
      o.categoria === 'dorso'
        ? caricaSvg(scene, textureOggetto(o), svgDorso(DORSI[o.id]), CARTA_W, CARTA_H)
        : caricaSvg(scene, textureOggetto(o), SVG_OGGETTI[o.id]!(), LATO_DECORAZIONE, LATO_DECORAZIONE),
    ),
  );
}

/** Tovaglia scelta a grandezza di schermo: si disegna la prima volta che serve. */
export function textureTovaglia(scene: Phaser.Scene, p: Progressi): string {
  const o = scelto(p, 'tovaglia');
  const chiave = `${o.id}-tavolo`;
  creaTextureTovaglia(scene, chiave, scene.scale.width, scene.scale.height, BANDE[o.id]);
  return chiave;
}

/** Texture dell'oggetto scelto per dorso, mangiare o bere. */
export function textureScelta(p: Progressi, categoria: Exclude<Categoria, 'tovaglia'>): string {
  return textureOggetto(scelto(p, categoria));
}
