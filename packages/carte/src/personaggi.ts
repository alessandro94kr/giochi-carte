/* eslint-disable ts-patterns/no-magic-numbers -- coordinate del ritratto SVG: dati grafici, non logica */
/**
 * Avversari "da bar di paese": personaggi con un ritratto e qualche battuta.
 * Stereotipi affettuosi; i testi hanno già la versione inglese per i giocatori stranieri.
 * Per aggiungere un avversario basta un nuovo elemento in PERSONAGGI.
 */

export type Momento = 'inizio' | 'prende' | 'perdePresa' | 'vince' | 'perde';

import { type Testo } from './lingua';

/** Una battuta (o un nome) in tutte le lingue del gioco. */
export type Battuta = Testo;

export interface Personaggio {
  readonly id: string;
  readonly nome: Battuta;
  /** Nome corto in maiuscolo, per il segnapunti. */
  readonly breve: Battuta;
  /** Mentre l'avversario decide (es. "Il nonno ci pensa…"). */
  readonly pensa: Battuta;
  /** Una riga di presentazione per il menu. */
  readonly descrizione: Battuta;
  /** Difficoltà dell'IA: 1 principiante … 4 esperto. */
  readonly livello: 1 | 2 | 3 | 4;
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

/* ------------------------------------------------------------------ */
/* Ritratti degli altri avversari: stessa base (tondo, spalle, viso),  */
/* cambiano capelli, cappello e dettagli.                               */
/* ------------------------------------------------------------------ */

interface Volto {
  readonly id: string;
  readonly sfondo: string;
  readonly abito: string;
  readonly pelle: string;
  readonly ombraPelle: string;
  /** Disegnato dietro al viso (capelli lunghi, crocchia). */
  readonly dietro?: string;
  /** Disegnato sopra al viso (capelli, cappello, baffi, occhiali). */
  readonly davanti: string;
  readonly bocca: string;
  readonly collo?: string;
}

const volto = (v: Volto): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <circle cx="100" cy="100" r="96" fill="${v.sfondo}" stroke="#8a5a12" stroke-width="6"/>
  <clipPath id="tondo-${v.id}"><circle cx="100" cy="100" r="93"/></clipPath>
  <g clip-path="url(#tondo-${v.id})">
    ${v.dietro ?? ''}
    <path d="M30,200 Q36,150 100,146 Q164,150 170,200 Z" fill="${v.abito}" stroke="#2b1d12" stroke-width="3"/>
    ${v.collo ?? ''}
    <rect x="86" y="128" width="28" height="24" fill="${v.ombraPelle}"/>
    <ellipse cx="100" cy="98" rx="44" ry="50" fill="${v.pelle}" stroke="#2b1d12" stroke-width="3"/>
    <ellipse cx="56" cy="104" rx="8" ry="12" fill="${v.ombraPelle}" stroke="#2b1d12" stroke-width="2.5"/>
    <ellipse cx="144" cy="104" rx="8" ry="12" fill="${v.ombraPelle}" stroke="#2b1d12" stroke-width="2.5"/>
    <circle cx="80" cy="98" r="4" fill="#2b1d12"/>
    <circle cx="120" cy="98" r="4" fill="#2b1d12"/>
    <path d="M100,100 Q95,114 99,118 Q104,119 106,116" fill="none" stroke="#2b1d12" stroke-width="2.5"/>
    <circle cx="74" cy="114" r="7" fill="#e89a86" opacity="0.5"/>
    <circle cx="126" cy="114" r="7" fill="#e89a86" opacity="0.5"/>
    ${v.bocca}
    ${v.davanti}
  </g>
</svg>`;

const ritrattoRosa = (): string =>
  volto({
    id: 'rosa',
    sfondo: '#f6dcd2',
    abito: '#b3261e',
    pelle: '#f3cfa8',
    ombraPelle: '#e2b48a',
    collo: '<path d="M70,150 Q100,172 130,150 L126,200 L74,200 Z" fill="#fbf3dc" stroke="#2b1d12" stroke-width="2.5"/>',
    dietro: '<circle cx="100" cy="40" r="26" fill="#3b2314" stroke="#2b1d12" stroke-width="3"/>',
    bocca: '<path d="M86,128 Q100,138 114,128 Q100,132 86,128 Z" fill="#c0392b" stroke="#7a1d14" stroke-width="2"/>',
    davanti: `
    <path d="M56,96 Q52,48 100,46 Q148,48 144,96 Q138,70 118,64 Q100,74 78,64 Q62,72 56,96 Z" fill="#4a2c18" stroke="#2b1d12" stroke-width="3"/>
    <path d="M72,90 Q80,86 88,90 M112,90 Q120,86 128,90" fill="none" stroke="#2b1d12" stroke-width="3" stroke-linecap="round"/>
    <circle cx="56" cy="122" r="5" fill="#e5b53a" stroke="#8a5a12" stroke-width="1.5"/>
    <circle cx="144" cy="122" r="5" fill="#e5b53a" stroke="#8a5a12" stroke-width="1.5"/>
    <path d="M126,56 Q140,50 146,62" fill="none" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>`,
  });

const ritrattoMaresciallo = (): string =>
  volto({
    id: 'maresciallo',
    sfondo: '#dfe6ee',
    abito: '#1f2f4a',
    pelle: '#eec39a',
    ombraPelle: '#dba97e',
    collo: '<path d="M84,148 L100,170 L116,148" fill="#f7f4ec" stroke="#2b1d12" stroke-width="2.5"/><path d="M40,190 L70,182 M160,190 L130,182" stroke="#e5b53a" stroke-width="5"/>',
    bocca: '<path d="M90,134 Q100,136 110,134" fill="none" stroke="#2b1d12" stroke-width="2.5" stroke-linecap="round"/>',
    davanti: `
    <path d="M66,124 Q82,112 100,120 Q118,112 134,124 Q120,130 100,126 Q80,130 66,124 Z" fill="#2b1d12"/>
    <path d="M70,88 L90,90 M110,90 L130,88" stroke="#2b1d12" stroke-width="5" stroke-linecap="round"/>
    <path d="M50,70 Q52,34 100,32 Q148,34 150,70 Z" fill="#1f2f4a" stroke="#2b1d12" stroke-width="3"/>
    <rect x="50" y="62" width="100" height="12" fill="#b3261e" stroke="#2b1d12" stroke-width="2.5"/>
    <path d="M48,74 Q100,92 152,74 Q148,84 100,88 Q52,84 48,74 Z" fill="#14202f" stroke="#2b1d12" stroke-width="2.5"/>
    <circle cx="100" cy="50" r="8" fill="#e5b53a" stroke="#8a5a12" stroke-width="2"/>`,
  });

const ritrattoToto = (): string =>
  volto({
    id: 'toto',
    sfondo: '#e3ecd8',
    abito: '#5b4a3a',
    pelle: '#e9b88f',
    ombraPelle: '#d29e74',
    collo: '<path d="M86,148 L100,166 L114,148" fill="#f3e3c3" stroke="#2b1d12" stroke-width="2.5"/>',
    bocca: '<path d="M82,126 Q100,146 118,126 Q100,134 82,126 Z" fill="#fff" stroke="#2b1d12" stroke-width="2.5"/>',
    davanti: `
    <path d="M58,92 Q56,80 62,72 M142,92 Q144,80 138,72" fill="none" stroke="#7a7a7a" stroke-width="8" stroke-linecap="round"/>
    <path d="M70,88 Q80,82 90,88 M110,88 Q120,82 130,88" fill="none" stroke="#5a5a5a" stroke-width="4" stroke-linecap="round"/>
    <path d="M48,68 Q52,36 104,36 Q156,38 158,60 Q172,64 162,72 Q104,58 46,74 Q40,70 48,68 Z" fill="#8c6b3e" stroke="#2b1d12" stroke-width="3"/>
    <path d="M60,62 L76,44 M80,58 L96,40 M100,56 L116,40 M120,56 L136,42 M140,58 L150,48" stroke="#6b4f2a" stroke-width="3"/>
    <path d="M60,48 Q100,40 150,52" fill="none" stroke="#6b4f2a" stroke-width="3"/>`,
  });

export const PERSONAGGI: readonly Personaggio[] = [
  {
    id: 'nonno-peppino',
    nome: { it: 'Nonno Peppino', en: 'Grandpa Peppino' },
    breve: { it: 'NONNO', en: 'GRANDPA' },
    pensa: { it: 'Il nonno ci pensa…', en: 'Grandpa is thinking…' },
    descrizione: { it: 'Gioca da sessant’anni, ma si distrae.', en: 'Sixty years at the table, but easily distracted.' },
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
      vince: [
        { it: 'Offri tu il caffè!', en: 'You pay for the espresso!' },
        { it: 'Torna quando hai fatto pratica!', en: 'Come back when you practise, eh!' },
        { it: 'Sessant’anni di esperienza, caro mio.', en: 'Sixty years of experience, my friend.' },
      ],
      perde: [
        { it: 'Va be’, la rivincita domani!', en: 'Okay, okay… rematch tomorrow!' },
        { it: 'Non ci vedo bene senza occhiali…', en: 'I can’t see well without my glasses…' },
        { it: 'Bravo! Ma non dirlo in giro.', en: 'Bravo! But don’t tell anybody.' },
      ],
    },
  },
  {
    id: 'rosa',
    nome: { it: 'Rosa la barista', en: 'Rosa the barista' },
    breve: { it: 'ROSA', en: 'ROSA' },
    pensa: { it: 'Rosa ci pensa…', en: 'Rosa is thinking…' },
    descrizione: { it: 'Tra un caffè e l’altro si ricorda tutte le carte.', en: 'Between espressos she remembers every card.' },
    livello: 2,
    ritratto: ritrattoRosa,
    battute: {
      inizio: [
        { it: 'Un caffè e una partita, come sempre?', en: 'An espresso and a game, as usual?' },
        { it: 'Ho cinque minuti, poi arriva la gente.', en: 'I have five minutes before the rush.' },
      ],
      prende: [
        { it: 'Questa la metto sul conto!', en: 'I’ll put this one on your tab!' },
        { it: 'Servita!', en: 'Served!' },
        { it: 'Al bar vince la casa.', en: 'At the bar, the house wins.' },
      ],
      perdePresa: [
        { it: 'Ma guarda questo…', en: 'Well, look at you…' },
        { it: 'Mi è scappata, uffa.', en: 'Oops, that one got away.' },
        { it: 'Il caffè mi ha distratta.', en: 'The coffee machine distracted me.' },
      ],
      vince: [
        { it: 'Il caffè lo paghi doppio!', en: 'You pay double for the espresso!' },
        { it: 'Torna domani, ti faccio lo sconto.', en: 'Come back tomorrow, I’ll give you a discount.' },
      ],
      perde: [
        { it: 'Va bene, il prossimo caffè lo offro io.', en: 'Fine, the next espresso is on me.' },
        { it: 'Complimenti! Ora però sparecchia.', en: 'Well done! Now clear the table.' },
      ],
    },
  },
  {
    id: 'maresciallo',
    nome: { it: 'Il Maresciallo', en: 'The Marshal' },
    breve: { it: 'MARESCIALLO', en: 'MARSHAL' },
    pensa: { it: 'Il Maresciallo indaga…', en: 'The Marshal investigates…' },
    descrizione: { it: 'In pensione, ma osserva tutto: anche le carte che peschi.', en: 'Retired, but he notices everything, even the cards you draw.' },
    livello: 3,
    ritratto: ritrattoMaresciallo,
    battute: {
      inizio: [
        { it: 'Documenti, prego. Scherzo: si gioca!', en: 'Papers, please. Just kidding: let’s play!' },
        { it: 'Trent’anni di servizio. Niente trucchi.', en: 'Thirty years of service. No tricks.' },
      ],
      prende: [
        { it: 'Sequestrata.', en: 'Confiscated.' },
        { it: 'L’avevo previsto.', en: 'I saw that coming.' },
        { it: 'Caso chiuso.', en: 'Case closed.' },
      ],
      perdePresa: [
        { it: 'Interessante… prendo nota.', en: 'Interesting… I’m taking notes.' },
        { it: 'Questa la mettiamo a verbale.', en: 'That goes in the report.' },
        { it: 'Mi è sfuggita. Capita.', en: 'It slipped away. It happens.' },
      ],
      vince: [
        { it: 'La legge è uguale per tutti.', en: 'The law is the same for everyone.' },
        { it: 'Partita archiviata.', en: 'Game filed and closed.' },
      ],
      perde: [
        { it: 'Mi arrendo. Ma ti tengo d’occhio.', en: 'I surrender. But I’m watching you.' },
        { it: 'Indagherò su come hai fatto.', en: 'I will investigate how you did it.' },
      ],
    },
  },
  {
    id: 'zio-toto',
    nome: { it: 'Zio Totò', en: 'Uncle Totò' },
    breve: { it: 'ZIO TOTÒ', en: 'UNCLE TOTÒ' },
    pensa: { it: 'Zio Totò fa i conti…', en: 'Uncle Totò is counting…' },
    descrizione: { it: 'Il campione del paese: alla fine della mano non sbaglia mai.', en: 'The village champion: he never misses an endgame.' },
    livello: 4,
    ritratto: ritrattoToto,
    battute: {
      inizio: [
        { it: 'Allora sei tu quello bravo?', en: 'So you are the good one, eh?' },
        { it: 'Il campione del paese sono io, sappilo.', en: 'I’m the village champion, just so you know.' },
      ],
      prende: [
        { it: 'Tutto calcolato.', en: 'All calculated.' },
        { it: 'Questa la sapevo già.', en: 'I knew that one already.' },
        { it: 'Ehehe, piano piano…', en: 'Hehe, slowly slowly…' },
      ],
      perdePresa: [
        { it: 'Bravo, bravo. Ma la mano è lunga.', en: 'Good, good. But the hand is long.' },
        { it: 'Te la lascio, per stavolta.', en: 'I’ll let you have it, this time.' },
        { it: 'Uhm. Non me l’aspettavo.', en: 'Hm. Didn’t expect that.' },
      ],
      vince: [
        { it: 'Il campione resta il campione!', en: 'The champion is still the champion!' },
        { it: 'Studia ancora un po’, giovane.', en: 'Study a little more, youngster.' },
      ],
      perde: [
        { it: 'Hai battuto il campione! Offro io a tutti!', en: 'You beat the champion! Drinks on me!' },
        { it: 'Non può essere… rivincita, subito!', en: 'Impossible… rematch, right now!' },
      ],
    },
  },
];

/** Una battuta a caso per il momento dato. */
export function battuta(p: Personaggio, momento: Momento, rng: () => number = Math.random): Battuta {
  const elenco = p.battute[momento];
  return elenco[Math.floor(rng() * elenco.length)]!;
}
