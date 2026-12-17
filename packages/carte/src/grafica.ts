/* eslint-disable ts-patterns/no-magic-numbers -- coordinate e scale del disegno SVG: sono dati grafici, non logica */
/**
 * Grafica originale delle carte italiane, disegnata in SVG dal codice.
 * Stile ispirato al mazzo napoletano, ma interamente nostro: nessun asset di terzi,
 * quindi nessun vincolo di licenza per la pubblicazione commerciale.
 *
 * Le funzioni restituiscono stringhe SVG pure (nessuna dipendenza da Phaser o dal DOM):
 * si possono usare in qualsiasi motore, salvare su file o testare.
 */
import { type Carta, type Seme, type Valore, idCarta } from './mazzo';

/** Dimensioni della carta in unità SVG (proporzione 5:8). */
export const CARTA_W = 200;
export const CARTA_H = 320;

interface Palette {
  /** Colore principale del seme (cornice, numeri). */
  principale: string;
  /** Colore scuro per i contorni. */
  scuro: string;
  /** Tinta chiara di sfondo per le figure. */
  tinta: string;
}

export const PALETTE: Record<Seme, Palette> = {
  coppe: { principale: '#b3261e', scuro: '#5e120d', tinta: '#f6e0d6' },
  denari: { principale: '#c27c0e', scuro: '#6b4206', tinta: '#f7ebcc' },
  spade: { principale: '#28507a', scuro: '#13283f', tinta: '#dde6f0' },
  bastoni: { principale: '#2f6b3a', scuro: '#173a1e', tinta: '#e1eedc' },
};

const ORO = '#e5b53a';
const ORO_SCURO = '#8a5a12';
const CARTONCINO = '#fbf6e9';
const INCHIOSTRO = '#2b1d12';

/* ------------------------------------------------------------------ */
/* Simboli dei semi: disegnati attorno a (0,0), alti circa 48 unità.   */
/* ------------------------------------------------------------------ */

function denaro(): string {
  const petali = Array.from({ length: 8 }, (_, i) => {
    const a = i * 45;
    return `<ellipse cx="0" cy="-8.5" rx="3.2" ry="6" transform="rotate(${a})" fill="#c0392b" stroke="${ORO_SCURO}" stroke-width="0.8"/>`;
  }).join('');
  return `
    <circle r="22" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="2.2"/>
    <circle r="17.5" fill="none" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <circle r="19.8" fill="none" stroke="#fff3c4" stroke-width="1" stroke-dasharray="2 2.2"/>
    ${petali}
    <circle r="4.2" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <circle r="1.6" fill="${ORO_SCURO}"/>`;
}

function coppa(): string {
  return `
    <path d="M-17,-17 C-17,0 -10,6 0,7 C10,6 17,0 17,-17 Z" fill="#c0392b" stroke="#5e120d" stroke-width="2"/>
    <path d="M-11,-12 C-11,-3 -7,1 -2,2" fill="none" stroke="#f2a08f" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-17,-9 C-10,-5 10,-5 17,-9" fill="none" stroke="${ORO}" stroke-width="2.6"/>
    <ellipse cx="0" cy="-17" rx="17" ry="4.5" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.8"/>
    <ellipse cx="0" cy="-17" rx="12" ry="2.4" fill="#5e120d"/>
    <rect x="-2.6" y="7" width="5.2" height="10" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.4"/>
    <ellipse cx="0" cy="12" rx="5.5" ry="2.6" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.4"/>
    <path d="M-13,24 C-11,18 -5,16 0,16 C5,16 11,18 13,24 Z" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.8"/>`;
}

function spada(): string {
  // Lama verso l'alto, impugnatura in basso.
  return `<g transform="rotate(180)">
    <path d="M-4,-7 L4,-7 L4,15 L0,24 L-4,15 Z" fill="#d7e0ea" stroke="#13283f" stroke-width="1.8" stroke-linejoin="round"/>
    <line x1="0" y1="-6" x2="0" y2="18" stroke="#8ea3b8" stroke-width="1.4"/>
    <path d="M-15,-11 Q0,-6 15,-11 L15,-6 Q0,-2 -15,-6 Z" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.6"/>
    <circle cx="-15" cy="-8.5" r="2.6" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <circle cx="15" cy="-8.5" r="2.6" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <rect x="-3" y="-21" width="6" height="11" rx="1.5" fill="#28507a" stroke="#13283f" stroke-width="1.4"/>
    <line x1="-3" y1="-17.5" x2="3" y2="-17.5" stroke="#9cb8d6" stroke-width="1"/>
    <line x1="-3" y1="-14" x2="3" y2="-14" stroke="#9cb8d6" stroke-width="1"/>
    <circle cx="0" cy="-24" r="4.2" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.4"/></g>`;
}

function bastone(): string {
  return `
    <path d="M-3.5,24 C-4.5,10 -7,-4 -9,-15 C-9,-23 -3,-26 1,-25 C7,-24 10,-19 8.5,-13 C6,-3 4,10 3.5,24 Z"
      fill="#9a6331" stroke="#4d2f12" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-5,-16 C-5,-20 -2,-22 1,-22" fill="none" stroke="#c8925a" stroke-width="2" stroke-linecap="round"/>
    <path d="M-7,-6 L-12,-9" stroke="#4d2f12" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M6,-1 L11,-4" stroke="#4d2f12" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M-4.5,9 L-9,7" stroke="#4d2f12" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M-12,-9 C-17,-12 -18,-18 -14,-20 C-12,-15 -11,-12 -12,-9 Z" fill="#3f8f4c" stroke="#173a1e" stroke-width="1.1"/>
    <path d="M11,-4 C16,-6 19,-11 16,-14 C13,-10 12,-7 11,-4 Z" fill="#3f8f4c" stroke="#173a1e" stroke-width="1.1"/>
    <path d="M-3.5,24 L3.5,24" stroke="#4d2f12" stroke-width="2"/>`;
}

const SIMBOLI: Record<Seme, () => string> = { coppe: coppa, denari: denaro, spade: spada, bastoni: bastone };

/** Simbolo del seme posizionato in (x, y) con scala e rotazione. */
function simbolo(seme: Seme, x: number, y: number, scala = 1, rot = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scala})">${SIMBOLI[seme]()}</g>`;
}

/* ------------------------------------------------------------------ */
/* Disposizione dei simboli per le carte numeriche (2..7).             */
/* ------------------------------------------------------------------ */

const SX = 72;
const DX = 128;
const POSIZIONI: Record<number, [number, number][]> = {
  2: [[100, 105], [100, 215]],
  3: [[100, 88], [100, 160], [100, 232]],
  4: [[SX, 105], [DX, 105], [SX, 215], [DX, 215]],
  5: [[SX, 98], [DX, 98], [100, 160], [SX, 222], [DX, 222]],
  6: [[SX, 92], [DX, 92], [SX, 160], [DX, 160], [SX, 228], [DX, 228]],
  7: [[SX, 82], [DX, 82], [100, 121], [SX, 160], [DX, 160], [SX, 238], [DX, 238]],
};
const SCALA_NUMERI: Record<number, number> = { 2: 1.35, 3: 1.25, 4: 1.12, 5: 1.05, 6: 1.05, 7: 0.95 };

/* ------------------------------------------------------------------ */
/* Figure: Fante (8), Cavallo (9), Re (10).                            */
/* ------------------------------------------------------------------ */

const PELLE = '#f1c9a0';
const PELLE_SCURA = '#a8714a';

function volto(cx: number, cy: number): string {
  return `
    <circle cx="${cx}" cy="${cy}" r="15" fill="${PELLE}" stroke="${INCHIOSTRO}" stroke-width="1.8"/>
    <circle cx="${cx - 5}" cy="${cy - 1}" r="1.6" fill="${INCHIOSTRO}"/>
    <circle cx="${cx + 5}" cy="${cy - 1}" r="1.6" fill="${INCHIOSTRO}"/>
    <path d="M${cx - 4},${cy + 7} Q${cx},${cy + 9.5} ${cx + 4},${cy + 7}" fill="none" stroke="${PELLE_SCURA}" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="${cx - 8}" cy="${cy + 4}" r="2.6" fill="#e89a86" opacity="0.6"/>
    <circle cx="${cx + 8}" cy="${cy + 4}" r="2.6" fill="#e89a86" opacity="0.6"/>`;
}

function fante(seme: Seme): string {
  const p = PALETTE[seme];
  return `
    <!-- gambe -->
    <rect x="86" y="200" width="11" height="46" fill="${p.scuro}"/>
    <rect x="103" y="200" width="11" height="46" fill="${p.principale}"/>
    <path d="M82,246 h17 v6 h-19 Z M101,246 h17 l2,6 h-19 Z" fill="${INCHIOSTRO}"/>
    <!-- tunica -->
    <path d="M72,128 Q100,116 128,128 L134,204 Q100,214 66,204 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="2"/>
    <path d="M100,122 L100,208" stroke="${ORO}" stroke-width="3"/>
    <path d="M68,184 Q100,194 132,184" fill="none" stroke="${ORO}" stroke-width="4"/>
    <circle cx="100" cy="142" r="2.4" fill="${ORO}"/><circle cx="100" cy="158" r="2.4" fill="${ORO}"/>
    <!-- braccia -->
    <path d="M74,132 Q58,160 64,182" fill="none" stroke="${p.scuro}" stroke-width="11" stroke-linecap="round"/>
    <path d="M126,132 Q140,150 134,166" fill="none" stroke="${p.scuro}" stroke-width="11" stroke-linecap="round"/>
    <circle cx="64" cy="184" r="6" fill="${PELLE}" stroke="${INCHIOSTRO}" stroke-width="1.4"/>
    <!-- colletto e testa -->
    <path d="M86,124 Q100,134 114,124 L110,118 Q100,124 90,118 Z" fill="#ffffff" stroke="${INCHIOSTRO}" stroke-width="1.4"/>
    ${volto(100, 102)}
    <path d="M85,98 Q86,84 100,84 Q114,84 115,98 Q112,90 100,90 Q88,90 85,98 Z" fill="#6b3f1d"/>
    <!-- berretto con piuma -->
    <ellipse cx="100" cy="86" rx="22" ry="7" fill="${p.scuro}" stroke="${INCHIOSTRO}" stroke-width="1.6"/>
    <path d="M84,86 Q100,64 116,86 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="1.6"/>
    <path d="M112,80 Q128,58 140,62 Q128,68 116,84" fill="#ffffff" stroke="${INCHIOSTRO}" stroke-width="1.3"/>
    <!-- simbolo tenuto in mano -->
    ${inMano(seme, 134, 168)}`;
}

function cavallo(seme: Seme): string {
  const p = PALETTE[seme];
  // Ridotto e spostato a sinistra perché la testa del cavallo resti nel riquadro.
  return `<g transform="translate(94 176) scale(0.86) translate(-100 -176)">
    <!-- cavallo -->
    <path d="M58,232 L62,258 M74,234 L72,260 M124,234 L128,260 M138,228 L144,256" stroke="#6e4524" stroke-width="7" stroke-linecap="round"/>
    <path d="M58,258 h8 M68,260 h8 M124,260 h8 M140,256 h8" stroke="${INCHIOSTRO}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="100" cy="212" rx="48" ry="27" fill="#a4683a" stroke="${INCHIOSTRO}" stroke-width="2"/>
    <path d="M56,206 Q40,214 42,240 Q50,226 58,222" fill="#3b2412" stroke="${INCHIOSTRO}" stroke-width="1.4"/>
    <path d="M128,196 Q140,160 150,150 L166,160 Q172,168 166,176 L152,172 Q148,190 146,212 Z" fill="#a4683a" stroke="${INCHIOSTRO}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M130,196 Q136,166 148,150 Q144,146 142,140 L138,150 Q128,170 124,196 Z" fill="#3b2412"/>
    <circle cx="157" cy="160" r="1.9" fill="${INCHIOSTRO}"/>
    <path d="M149,150 L151,141 L155,150" fill="#a4683a" stroke="${INCHIOSTRO}" stroke-width="1.4"/>
    <path d="M150,166 L118,186" stroke="${p.scuro}" stroke-width="2"/>
    <!-- gualdrappa -->
    <path d="M78,192 Q100,184 122,192 L126,226 Q100,234 74,226 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="1.8"/>
    <path d="M76,220 Q100,228 124,220" fill="none" stroke="${ORO}" stroke-width="3.5"/>
    <!-- cavaliere -->
    <path d="M88,198 L84,222" stroke="${p.scuro}" stroke-width="10" stroke-linecap="round"/>
    <path d="M82,144 Q100,136 118,144 L116,196 Q100,202 84,196 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="2"/>
    <path d="M84,180 Q100,186 116,180" fill="none" stroke="${ORO}" stroke-width="3.5"/>
    <path d="M114,150 Q126,164 120,182" fill="none" stroke="${p.scuro}" stroke-width="9" stroke-linecap="round"/>
    <path d="M86,150 Q74,140 72,122" fill="none" stroke="${p.scuro}" stroke-width="9" stroke-linecap="round"/>
    ${volto(100, 122)}
    <!-- elmo piumato -->
    <path d="M84,118 Q84,98 100,98 Q116,98 116,118 L112,114 Q100,108 88,114 Z" fill="#c9d3de" stroke="${INCHIOSTRO}" stroke-width="1.6"/>
    <path d="M100,98 Q96,82 108,76 Q106,86 112,92 Q106,92 100,98 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="1.2"/>
    <!-- simbolo alzato -->
    ${inMano(seme, 72, 122, 0.85)}</g>`;
}

function re(seme: Seme): string {
  const p = PALETTE[seme];
  return `
    <!-- mantello -->
    <path d="M100,124 Q62,132 52,252 L148,252 Q138,132 100,124 Z" fill="${p.principale}" stroke="${INCHIOSTRO}" stroke-width="2"/>
    <path d="M56,250 Q100,240 144,250" fill="none" stroke="#ffffff" stroke-width="7"/>
    <path d="M56,250 Q100,240 144,250" fill="none" stroke="${INCHIOSTRO}" stroke-width="7" stroke-dasharray="1.5 9" opacity="0.8"/>
    <!-- veste -->
    <path d="M84,136 Q100,130 116,136 L120,246 L80,246 Z" fill="${p.tinta}" stroke="${INCHIOSTRO}" stroke-width="1.6"/>
    <path d="M100,136 L100,246" stroke="${ORO}" stroke-width="4"/>
    <path d="M82,196 L118,196" stroke="${ORO}" stroke-width="5"/>
    <!-- collo di ermellino -->
    <path d="M78,130 Q100,146 122,130 Q120,122 100,122 Q80,122 78,130 Z" fill="#ffffff" stroke="${INCHIOSTRO}" stroke-width="1.6"/>
    <circle cx="92" cy="132" r="1.4" fill="${INCHIOSTRO}"/><circle cx="108" cy="132" r="1.4" fill="${INCHIOSTRO}"/><circle cx="100" cy="136" r="1.4" fill="${INCHIOSTRO}"/>
    <!-- braccio con simbolo -->
    <path d="M118,142 Q138,156 134,176" fill="none" stroke="${p.scuro}" stroke-width="11" stroke-linecap="round"/>
    <path d="M82,142 Q66,168 84,186" fill="none" stroke="${p.scuro}" stroke-width="11" stroke-linecap="round"/>
    <circle cx="86" cy="187" r="6" fill="${PELLE}" stroke="${INCHIOSTRO}" stroke-width="1.4"/>
    <!-- testa, barba, corona -->
    ${volto(100, 100)}
    <path d="M86,104 Q88,126 100,128 Q112,126 114,104 Q110,112 100,113 Q90,112 86,104 Z" fill="#7a5230" stroke="${INCHIOSTRO}" stroke-width="1.3"/>
    <path d="M94,110 Q100,107 106,110" fill="none" stroke="#7a5230" stroke-width="3" stroke-linecap="round"/>
    <path d="M83,90 L83,70 L91,80 L100,64 L109,80 L117,70 L117,90 Z" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="83" y="86" width="34" height="6" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.4"/>
    <circle cx="100" cy="76" r="2.6" fill="#c0392b"/><circle cx="91" cy="89" r="1.8" fill="#28507a"/><circle cx="109" cy="89" r="1.8" fill="#2f6b3a"/>
    ${inMano(seme, 134, 178)}`;
}


/* Armi e oggetti impugnati dalle figure: (0,0) è il punto della mano. */

function spadaLunga(): string {
  return `
    <path d="M-5,-13 L5,-13 L5,-92 L0,-105 L-5,-92 Z" fill="#d7e0ea" stroke="#13283f" stroke-width="2" stroke-linejoin="round"/>
    <line x1="0" y1="-16" x2="0" y2="-94" stroke="#8ea3b8" stroke-width="1.6"/>
    <path d="M-20,-15 Q0,-9 20,-15 L20,-9 Q0,-4 -20,-9 Z" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.6"/>
    <circle cx="-20" cy="-12" r="3.2" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <circle cx="20" cy="-12" r="3.2" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.2"/>
    <rect x="-3.5" y="-6" width="7" height="15" rx="2" fill="#28507a" stroke="#13283f" stroke-width="1.4"/>
    <circle cx="0" cy="12" r="5" fill="${ORO}" stroke="${ORO_SCURO}" stroke-width="1.4"/>`;
}

function bastoneLungo(): string {
  return `
    <path d="M-4,20 C-5,-20 -9,-58 -12,-78 C-14,-95 -2,-103 4,-101 C13,-98 15,-88 12,-77 C9,-55 5,-20 4,20 Z"
      fill="#9a6331" stroke="#4d2f12" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-7,-84 C-7,-92 -2,-96 3,-96" fill="none" stroke="#c8925a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-9,-62 L-16,-67" stroke="#4d2f12" stroke-width="4" stroke-linecap="round"/>
    <path d="M9,-48 L16,-53" stroke="#4d2f12" stroke-width="4" stroke-linecap="round"/>
    <path d="M-6,-30 L-12,-33" stroke="#4d2f12" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M-16,-67 C-23,-71 -24,-79 -19,-82 C-16,-76 -15,-71 -16,-67 Z" fill="#3f8f4c" stroke="#173a1e" stroke-width="1.1"/>
    <path d="M16,-53 C23,-55 27,-62 23,-66 C19,-61 17,-57 16,-53 Z" fill="#3f8f4c" stroke="#173a1e" stroke-width="1.1"/>`;
}

/** L'oggetto del seme tenuto in mano da una figura: spade e bastoni lunghi come armi, coppe e denari grandi. */
function inMano(seme: Seme, x: number, y: number, scala = 1): string {
  const oggetto =
    seme === 'spade' ? spadaLunga()
    : seme === 'bastoni' ? bastoneLungo()
    : `<g transform="translate(-6 -27) scale(1.4)">${SIMBOLI[seme]()}</g>`;
  const mano = `<circle r="6.5" fill="${PELLE}" stroke="${INCHIOSTRO}" stroke-width="1.4"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scala})">${oggetto}${mano}</g>`;
}

/**
 * Come si scrivono le figure. "numeri" è il mazzo napoletano classico (8, 9, 10 e FANTE, CAVALLO, RE);
 * "lettere" è per chi non conosce le carte italiane: J, Kn, K e JACK, KNIGHT, KING.
 */
export type StileFigure = 'numeri' | 'lettere';

const NOMI_FIGURE: Record<StileFigure, Record<number, string>> = {
  numeri: { 8: 'FANTE', 9: 'CAVALLO', 10: 'RE' },
  lettere: { 8: 'JACK', 9: 'KNIGHT', 10: 'KING' },
};
const LETTERE_FIGURE: Record<number, string> = { 8: 'J', 9: 'Kn', 10: 'K' };
const FIGURE: Record<number, (s: Seme) => string> = { 8: fante, 9: cavallo, 10: re };

/* ------------------------------------------------------------------ */
/* Composizione della carta                                            */
/* ------------------------------------------------------------------ */

function indiceAngolo(valore: Valore, seme: Seme, stile: StileFigure): string {
  const p = PALETTE[seme];
  const lettera = stile === 'lettere' ? LETTERE_FIGURE[valore] : undefined;
  const etichetta = lettera ?? `${valore}`;
  // Il 10 (e "Kn") ha la stessa altezza degli altri, ristretto in orizzontale per stare nell'angolo.
  const stretto = etichetta.length > 1 ? 0.68 : 1;
  const testo = (x: number, y: number) =>
    `<text transform="translate(${x} ${y}) scale(${stretto} 1)" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="44" fill="${p.principale}" stroke="${CARTONCINO}" stroke-width="1" paint-order="stroke">${etichetta}</text>`;
  // 6 e 9 sottolineati, per distinguerli quando la carta è capovolta.
  const sottolineato = !lettera && (valore === 6 || valore === 9) ? `<rect x="17" y="54" width="20" height="3" rx="1" fill="${p.principale}"/>` : '';
  const angolo = `${testo(27, 50)}${sottolineato}${simbolo(seme, 27, 74, 0.48)}`;
  return `${angolo}<g transform="rotate(180 ${CARTA_W / 2} ${CARTA_H / 2})">${angolo}</g>`;
}

function corpo(c: Carta, stile: StileFigure): string {
  const p = PALETTE[c.seme];
  if (c.valore === 1) {
    return `
      <circle cx="100" cy="160" r="62" fill="${p.tinta}" stroke="${p.principale}" stroke-width="2"/>
      <circle cx="100" cy="160" r="55" fill="none" stroke="${p.principale}" stroke-width="1" stroke-dasharray="3 3"/>
      ${simbolo(c.seme, 100, 160, 2.15)}`;
  }
  if (c.valore <= 7) {
    const s = SCALA_NUMERI[c.valore]!;
    return POSIZIONI[c.valore]!.map(([x, y]) => simbolo(c.seme, x, y, s)).join('');
  }
  const nome = NOMI_FIGURE[stile][c.valore]!;
  return `
    <clipPath id="riquadro-${idCarta(c)}"><rect x="44" y="40" width="112" height="226" rx="6"/></clipPath>
    <rect x="44" y="40" width="112" height="226" rx="6" fill="${p.tinta}"/>
    <g clip-path="url(#riquadro-${idCarta(c)})">
      <rect x="44" y="236" width="112" height="30" fill="${p.principale}" opacity="0.18"/>
      ${FIGURE[c.valore]!(c.seme)}
    </g>
    <rect x="44" y="40" width="112" height="226" rx="6" fill="none" stroke="${p.principale}" stroke-width="2.5"/>
    <rect x="58" y="266" width="84" height="20" rx="4" fill="${p.principale}"/>
    <text x="100" y="281" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="13" letter-spacing="1.5" fill="#ffffff">${nome}</text>`;
}

/** SVG completo di una carta scoperta. */
export function svgCarta(c: Carta, stile: StileFigure = 'numeri'): string {
  const p = PALETTE[c.seme];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARTA_W} ${CARTA_H}" width="${CARTA_W}" height="${CARTA_H}">
  <rect x="1.5" y="1.5" width="${CARTA_W - 3}" height="${CARTA_H - 3}" rx="14" fill="${CARTONCINO}" stroke="#3a2a1c" stroke-width="3"/>
  <rect x="8" y="8" width="${CARTA_W - 16}" height="${CARTA_H - 16}" rx="9" fill="none" stroke="${p.principale}" stroke-width="1.6"/>
  ${corpo(c, stile)}
  ${indiceAngolo(c.valore, c.seme, stile)}
</svg>`;
}

/** SVG del dorso, uguale per tutte le carte. */
export function svgDorso(): string {
  const rosso = '#8e1f1f';
  const rossoScuro = '#5c1212';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARTA_W} ${CARTA_H}" width="${CARTA_W}" height="${CARTA_H}">
  <defs>
    <pattern id="rombi" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="${rosso}"/>
      <path d="M10,0 L20,10 L10,20 L0,10 Z" fill="none" stroke="${ORO}" stroke-width="1" opacity="0.55"/>
      <circle cx="10" cy="10" r="1.6" fill="${ORO}" opacity="0.8"/>
    </pattern>
  </defs>
  <rect x="1.5" y="1.5" width="${CARTA_W - 3}" height="${CARTA_H - 3}" rx="14" fill="${CARTONCINO}" stroke="#3a2a1c" stroke-width="3"/>
  <rect x="10" y="10" width="${CARTA_W - 20}" height="${CARTA_H - 20}" rx="8" fill="url(#rombi)" stroke="${rossoScuro}" stroke-width="2"/>
  <rect x="16" y="16" width="${CARTA_W - 32}" height="${CARTA_H - 32}" rx="5" fill="none" stroke="${ORO}" stroke-width="1.5"/>
  <ellipse cx="100" cy="160" rx="46" ry="58" fill="${rossoScuro}" stroke="${ORO}" stroke-width="3"/>
  <ellipse cx="100" cy="160" rx="39" ry="51" fill="none" stroke="${ORO}" stroke-width="1" stroke-dasharray="2 3"/>
  ${simbolo('coppe', 100, 128, 0.5)}
  ${simbolo('denari', 72, 160, 0.5)}
  ${simbolo('spade', 128, 160, 0.5)}
  ${simbolo('bastoni', 100, 192, 0.5)}
</svg>`;
}
