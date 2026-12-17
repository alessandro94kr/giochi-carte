/* eslint-disable ts-patterns/no-magic-numbers -- coordinate del ritratto SVG: dati grafici, non logica */
/**
 * Avversari "da bar di paese": personaggi con un ritratto e qualche battuta.
 * Stereotipi affettuosi; i testi hanno già la versione inglese per i giocatori stranieri.
 * Per aggiungere un avversario basta un nuovo elemento in PERSONAGGI.
 */

export type Momento = 'inizio' | 'prende' | 'perdePresa' | 'vince' | 'perde';

export interface Battuta {
  readonly it: string;
  readonly en: string;
}

export interface Personaggio {
  readonly id: string;
  readonly nome: Battuta;
  /** Difficoltà prevista (1 facile … 3 difficile): l'IA la userà più avanti. */
  readonly livello: 1 | 2 | 3;
  readonly battute: Readonly<Record<Momento, readonly Battuta[]>>;
  readonly ritratto: () => string;
}

const ritrattoNonno = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <circle cx="100" cy="100" r="96" fill="#f3e3c3" stroke="#8a5a12" stroke-width="6"/>
  <clipPath id="tondo-nonno"><circle cx="100" cy="100" r="93"/></clipPath>
  <g clip-path="url(#tondo-nonno)">
    <path d="M30,200 Q36,150 100,146 Q164,150 170,200 Z" fill="#f7f4ec" stroke="#2b1d12" stroke-width="3"/>
    <path d="M56,200 L66,152 M144,200 L134,152" stroke="#7a2e1f" stroke-width="10"/>
    <path d="M86,148 L100,168 L114,148" fill="none" stroke="#2b1d12" stroke-width="3"/>
    <rect x="86" y="128" width="28" height="24" fill="#e9b48c"/>
    <ellipse cx="100" cy="98" rx="44" ry="50" fill="#f1c9a0" stroke="#2b1d12" stroke-width="3"/>
    <ellipse cx="56" cy="104" rx="8" ry="12" fill="#e9b48c" stroke="#2b1d12" stroke-width="2.5"/>
    <ellipse cx="144" cy="104" rx="8" ry="12" fill="#e9b48c" stroke="#2b1d12" stroke-width="2.5"/>
    <path d="M70,86 Q80,78 90,86" fill="none" stroke="#9e9e9e" stroke-width="6" stroke-linecap="round"/>
    <path d="M110,86 Q120,78 130,86" fill="none" stroke="#9e9e9e" stroke-width="6" stroke-linecap="round"/>
    <path d="M74,96 Q80,92 86,96" fill="none" stroke="#2b1d12" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M114,96 Q120,92 126,96" fill="none" stroke="#2b1d12" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M100,96 Q94,114 98,118 Q104,120 106,116" fill="#e9a07f" stroke="#2b1d12" stroke-width="2.5"/>
    <circle cx="74" cy="112" r="7" fill="#e89a86" opacity="0.6"/>
    <circle cx="126" cy="112" r="7" fill="#e89a86" opacity="0.6"/>
    <path d="M64,126 Q80,112 100,122 Q120,112 136,126 Q126,136 112,130 Q100,128 88,130 Q74,136 64,126 Z" fill="#d8d8d8" stroke="#2b1d12" stroke-width="2.5"/>
    <path d="M90,136 Q100,140 110,136" fill="none" stroke="#2b1d12" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M52,72 Q56,40 100,38 Q150,38 154,66 Q170,70 160,78 Q100,66 48,80 Q42,74 52,72 Z" fill="#5b4a3a" stroke="#2b1d12" stroke-width="3"/>
    <path d="M60,66 Q100,52 146,62" fill="none" stroke="#7a6652" stroke-width="2.5"/>
  </g>
</svg>`;

export const PERSONAGGI: readonly Personaggio[] = [
  {
    id: 'nonno-peppino',
    nome: { it: 'Nonno Peppino', en: 'Grandpa Peppino' },
    livello: 1,
    ritratto: ritrattoNonno,
    battute: {
      inizio: [
        { it: 'Uè, giovanotto! Si gioca?', en: 'Eh, young man! We play, eh?' },
        { it: 'Al bar si gioca da sessant’anni, io.', en: 'Sixty years I play cards at this bar!' },
      ],
      prende: [
        { it: 'E vai! Questa è mia!', en: 'Mamma mia, this one is mine!' },
        { it: 'Impara, impara…', en: 'You watch and learn, eh…' },
        { it: 'Ah, la gioventù!', en: 'Ah, the youth of today!' },
      ],
      perdePresa: [
        { it: 'Mannaggia!', en: 'Mannaggia! Bad luck!' },
        { it: 'Eh, mi hai fregato…', en: 'Eh, you tricked me…' },
        { it: 'Fortuna del principiante.', en: 'Beginner’s luck, capisci?' },
      ],
      vince: [{ it: 'Offri tu il caffè!', en: 'You pay for the espresso!' }],
      perde: [{ it: 'Va be’, la rivincita domani!', en: 'Okay, okay… rematch tomorrow!' }],
    },
  },
];

/** Una battuta a caso per il momento dato. */
export function battuta(p: Personaggio, momento: Momento, rng: () => number = Math.random): Battuta {
  const elenco = p.battute[momento];
  return elenco[Math.floor(rng() * elenco.length)]!;
}
