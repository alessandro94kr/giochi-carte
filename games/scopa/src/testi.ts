/**
 * Tutti i testi della Scopa, in italiano e inglese.
 * Le scene non scrivono mai testi direttamente: li prendono da qui con `t()`.
 * Pensati per chi la Scopa non l'ha mai vista: frasi brevi, un concetto alla volta.
 */
import { type Testo } from '@giochi/carte';

const plurale = (n: number, uno: Testo, molti: Testo): Testo => (n === 1 ? uno : molti);

export const TESTI = {
  caricamento: { it: 'Caricamento…', en: 'Loading…' },
  sottotitolo: { it: 'al bar del paese', en: 'at the village bar' },
  gioca: { it: 'Gioca', en: 'Play' },
  continua: (a: number, b: number): Testo => ({ it: `Continua ${a}–${b}`, en: `Continue ${a}–${b}` }),
  ricomincia: { it: 'ricomincia da capo', en: 'start over' },
  siSblocca: (nome: Testo): Testo => ({ it: `Si sblocca battendo ${nome.it}`, en: `Beat ${nome.en} to unlock` }),
  record: (v: number, p: number): Testo => ({ it: `Vinte ${v} · Perse ${p}`, en: `Won ${v} · Lost ${p}` }),
  sfidaDelGiorno: { it: 'Sfida del giorno', en: 'Daily challenge' },
  sfidaSpiegazione: { it: 'Una mano contro Zio Totò, stesse carte per tutti', en: 'One hand against Uncle Totò, same cards for everyone' },
  sfidaOggi: (punti: number, giorni: number): Testo => {
    const g = plurale(giorni, { it: 'giorno', en: 'day' }, { it: 'giorni', en: 'days' });
    return { it: `Oggi: ${punti} punti · ${giorni} ${g.it} di fila`, en: `Today: ${punti} points · ${giorni}-${g.en} streak` };
  },
  aPunti: (n: number): Testo => ({ it: `A ${n} punti`, en: `To ${n} points` }),
  aiuti: (attivi: boolean): Testo => ({ it: `Aiuti: ${attivi ? 'sì' : 'no'}`, en: `Hints: ${attivi ? 'on' : 'off'}` }),
  regole: { it: 'Regole', en: 'Rules' },
  serie: (ora: number, record: number): Testo => ({ it: `Vittorie di fila: ${ora} · record ${record}`, en: `Win streak: ${ora} · best ${record}` }),

  // Tavolo.
  tu: { it: 'TU', en: 'YOU' },
  sfidaBarra: { it: 'SFIDA\ndel giorno', en: 'DAILY\nchallenge' },
  barraMano: (mano: number, a: number, b: number, obiettivo: number): Testo => ({
    it: `MANO ${mano}\npartita ${a}–${b} · a ${obiettivo}`,
    en: `HAND ${mano}\nmatch ${a}–${b} · to ${obiettivo}`,
  }),
  carte: (n: number): Testo => plurale(n, { it: '1 carta', en: '1 card' }, { it: `${n} carte`, en: `${n} cards` }),
  scope: (n: number): Testo => plurale(n, { it: '1 scopa', en: '1 scopa' }, { it: `${n} scope`, en: `${n} scopas` }),
  toccaATe: { it: 'Tocca a te', en: 'Your turn' },
  aiuto: { it: 'Aiuto', en: 'Hint' },
  annulla: { it: 'Annulla', en: 'Undo' },
  scopa: { it: 'SCOPA!', en: 'SCOPA!' },
  /** Sotto la scritta grande, per chi non sa cosa sia. */
  scopaSotto: { it: '+1 punto: tavolo pulito', en: '+1 point: table cleared' },
  cosaPrendi: { it: 'Cosa prendi?', en: 'What do you take?' },
  restaInTavola: { it: 'resta in tavola', en: 'stays on the table' },
  prende: { it: 'prende', en: 'takes' },
  nuoveCarte: { it: 'Altre 3 carte', en: '3 more cards' },
  ultimeCarte: { it: 'Ultime carte!', en: 'Last cards!' },
  restoA: (chi: Testo): Testo => ({ it: `Il resto del tavolo va a ${chi.it}`, en: `The rest of the table goes to ${chi.en}` }),
  te: { it: 'te', en: 'you' },

  // Fine mano.
  fineMano: (n: number): Testo => ({ it: `Fine mano ${n}`, en: `End of hand ${n}` }),
  fineSfida: { it: 'Fine della sfida', en: 'Challenge over' },
  voce: {
    carte: { it: 'Carte', en: 'Cards' },
    denari: { it: 'Denari', en: 'Coins' },
    settebello: { it: 'Settebello', en: 'Settebello' },
    primiera: { it: 'Primiera', en: 'Primiera' },
    scope: { it: 'Scope', en: 'Scopas' },
    totale: { it: 'Punti della mano', en: 'Points this hand' },
  },
  /** Una riga di spiegazione sotto ogni voce, per chi gioca le prime volte. */
  spiegaVoce: {
    carte: { it: 'chi ne ha prese di più', en: 'most cards taken' },
    denari: { it: 'chi ha più carte di denari', en: 'most coin cards' },
    settebello: { it: 'il 7 di denari', en: 'the 7 of coins' },
    primiera: { it: 'i migliori 7, 6 e Assi', en: 'best 7s, 6s and Aces' },
    scope: { it: '1 punto per ogni scopa', en: '1 point per scopa' },
  },
  partita: { it: 'Partita', en: 'Match' },
  siVinceA: (n: number): Testo => ({ it: `Si vince a ${n} punti`, en: `First to ${n} points wins` }),
  prossimaMano: { it: 'Prossima mano', en: 'Next hand' },
  haiVinto: { it: 'Hai vinto!', en: 'You won!' },
  haiPerso: { it: 'Hai perso', en: 'You lost' },
  vittorieDiFila: (n: number): Testo => ({ it: `${n} vittorie di fila!`, en: `${n} wins in a row!` }),
  nuovoAvversario: (nome: Testo): Testo => ({ it: `Nuovo avversario: ${nome.it}!`, en: `New opponent: ${nome.en}!` }),
  rivincita: { it: 'Rivincita', en: 'Rematch' },
  menu: { it: 'Menu', en: 'Menu' },
  miglioreDiOggi: (n: number): Testo => ({ it: `Migliore di oggi: ${n} punti`, en: `Today's best: ${n} points` }),
  giorniDiFila: (n: number): Testo => {
    const g = plurale(n, { it: 'giorno', en: 'day' }, { it: 'giorni', en: 'days' });
    return { it: `${n} ${g.it} di fila · domani carte nuove`, en: `${n}-${g.en} streak · new cards tomorrow` };
  },
  riprova: { it: 'Riprova', en: 'Try again' },

  // Pausa e regole.
  pausa: { it: 'Pausa', en: 'Paused' },
  riprendi: { it: 'Riprendi', en: 'Resume' },
  comeSiGioca: (i: number, n: number): Testo => ({ it: `Come si gioca · ${i}/${n}`, en: `How to play · ${i}/${n}` }),
  indietro: { it: 'Indietro', en: 'Back' },
  avanti: { it: 'Avanti', en: 'Next' },
  siGioca: { it: 'Si gioca!', en: 'Let’s play!' },
  manoDiProva: { it: 'Mano di prova con Peppino', en: 'Practice hand with Peppino' },
} as const;

/** Le pagine delle regole (le carte disegnate sotto al testo sono in sovrapposizioni.ts). */
export const PAGINE_REGOLE = [
  {
    titolo: { it: 'Lo scopo', en: 'The goal' },
    testo: {
      it: 'Si gioca in due con il mazzo italiano da 40 carte: quattro semi (coppe, denari, spade, bastoni), dall’Asso (1) al 10. Si prendono carte dal tavolo per fare punti. Vince chi arriva per primo a 11 punti.',
      en: 'Two players, the 40-card Italian deck: four suits (cups, coins, swords, clubs), from Ace (1) to 10. Capture cards from the table to score points. First to 11 points wins.',
    },
  },
  {
    titolo: { it: 'Prendere', en: 'Capturing' },
    testo: {
      it: 'Hai 3 carte, in tavola ce ne sono 4. A turno giochi una carta: se in tavola c’è una carta dello stesso valore, la prendi. Qui il 5 prende il 5.',
      en: 'You hold 3 cards and 4 are face up on the table. On your turn play one card: if a table card has the same value, you capture it. Here the 5 takes the 5.',
    },
  },
  {
    titolo: { it: 'La somma', en: 'Adding up' },
    testo: {
      it: 'Puoi anche prendere più carte che sommate fanno il valore della tua: il 7 prende 3 + 4. Ma se c’è la carta uguale devi prendere quella. Se non prendi niente, la tua carta resta in tavola.',
      en: 'You can also capture several cards that add up to your card: the 7 takes 3 + 4. But if there is a card of the same value you must take that one. If you capture nothing, your card stays on the table.',
    },
  },
  {
    titolo: { it: 'La scopa!', en: 'The scopa!' },
    testo: {
      it: 'Se prendi tutte le carte del tavolo fai “scopa”: 1 punto subito. Finite le 3 carte se ne danno altre 3, finché il mazzo non finisce. Quello che resta in tavola va a chi ha preso per ultimo.',
      en: 'Clear the whole table and you make a “scopa” (Italian for broom): 1 point right away. When your 3 cards are gone you get 3 more, until the deck runs out. Cards left on the table go to the last player who captured.',
    },
  },
  {
    titolo: { it: 'I punti', en: 'Scoring' },
    testo: {
      it: 'A fine mano: 1 punto a chi ha più carte, 1 a chi ha più denari, 1 a chi ha il Settebello (il 7 di denari), 1 per la primiera, più le scope.',
      en: 'At the end of each hand: 1 point for most cards, 1 for most coins, 1 for the Settebello (the 7 of coins), 1 for the primiera, plus 1 per scopa.',
    },
  },
  {
    titolo: { it: 'La primiera', en: 'The primiera' },
    testo: {
      it: 'Per la primiera conta la carta migliore di ogni seme: vale tanto il 7, poi il 6, poi l’Asso. In pratica: chi prende più 7 di solito la vince. Nel riepilogo te la contiamo noi.',
      en: 'For the primiera your best card in each suit counts: 7s are worth the most, then 6s, then Aces. In short: whoever takes more 7s usually wins it. The end-of-hand summary works it out for you.',
    },
  },
] as const satisfies readonly { titolo: Testo; testo: Testo }[];

/** Consigli: ciascuno compare una volta sola, se gli aiuti sono attivi (nella mano di prova li dice Peppino). */
export const CONSIGLI = {
  uguale: {
    it: 'Hai una carta dello stesso valore di una in tavola: giocala e la prendi. Le carte con il pallino verde prendono qualcosa.',
    en: 'One of your cards matches a table card: play it to capture. Cards with a green dot can capture something.',
  },
  somma: {
    it: 'Puoi prendere con la somma: per esempio un 7 prende un 3 e un 4 insieme. Tocca una carta per vedere cosa prende.',
    en: 'You can capture by adding up: for example a 7 takes a 3 and a 4 together. Tap a card to see what it captures.',
  },
  scelta: {
    it: 'Questa carta può prendere in più modi: scegli tu quali carte portarti a casa.',
    en: 'This card can capture in more than one way: you choose which cards to take.',
  },
  nessuna: {
    it: 'Nessuna tua carta prende: scegline una da lasciare in tavola. Meglio non lasciare carte che sommate fanno 10 o meno, o l’avversario fa scopa!',
    en: 'None of your cards can capture: pick one to leave on the table. Avoid leaving cards that add up to 10 or less, or your opponent may clear the table!',
  },
  scopa: {
    it: 'Scopa! Chi prende tutte le carte del tavolo fa 1 punto. La carta della scopa resta scoperta sul mucchio.',
    en: 'Scopa! Whoever clears the whole table scores 1 point. The scopa card is kept face up on the pile.',
  },
  distribuzione: {
    it: 'Finite le carte in mano, se ne danno altre 3 a testa. In tavola non se ne aggiungono.',
    en: 'When both hands are empty, 3 more cards each. No new cards go on the table.',
  },
  ultima: {
    it: 'Ultime carte del mazzo! Quello che resta in tavola alla fine va a chi ha preso per ultimo (e non vale come scopa).',
    en: 'Last cards of the deck! Whatever is left on the table goes to the last player who captured (it doesn’t count as a scopa).',
  },
} as const satisfies Record<string, Testo>;
export type Consiglio = keyof typeof CONSIGLI;

/** Mano di prova guidata: la prima partita, con Peppino che spiega mentre si gioca. */
export const GUIDA = {
  barra: { it: 'MANO\ndi prova', en: 'PRACTICE\nhand' },
  benvenuto: {
    it: 'Benvenuto all’osteria! Facciamo una mano di prova di Scopa: ti spiego io mentre giochi. Hai 3 carte, in tavola ce ne sono 4.',
    en: 'Welcome to the tavern! Let’s play a practice hand of Scopa: I’ll explain as we go. You hold 3 cards and 4 are on the table.',
  },
  valori: {
    it: 'Ogni carta vale il suo numero: l’Asso 1, poi 2, 3… fino a 10. Lo scopo è prendere carte dal tavolo, soprattutto i 7 e i denari.',
    en: 'Each card is worth its number: Ace 1, then 2, 3… up to 10. The aim is to capture table cards, especially 7s and coins.',
  },
  avversario: {
    it: 'Ora tocca a me. Guarda bene cosa prendo!',
    en: 'Now it’s my turn. Watch what I take!',
  },
  fine: (mio: number, suo: number, obiettivo: number): Testo => ({
    it: `Mano finita: tu ${mio}, io ${suo}. Una partita vera si gioca su più mani, finché qualcuno arriva a ${obiettivo} punti. Ora sai tutto: giochiamo sul serio?`,
    en: `Hand over: you ${mio}, me ${suo}. A real match goes on over several hands until someone reaches ${obiettivo} points. Now you know it all: shall we play for real?`,
  }),
  titoloFine: { it: 'Pronto!', en: 'You’re ready!' },
} as const;

/** Battute della scopa, per avversario: quando la fa lui e quando la subisce. */
export const BATTUTE_SCOPA: Readonly<Record<string, { fa: readonly Testo[]; subisce: readonly Testo[] }>> = {
  'nonno-peppino': {
    fa: [
      { it: 'Scopa! Come ai vecchi tempi!', en: 'Scopa! Just like the old days!' },
      { it: 'Scopa! Ci vedo ancora, eh!', en: 'Scopa! My eyes still work, eh!' },
    ],
    subisce: [
      { it: 'Mannaggia, tavolo pulito!', en: 'Mannaggia, a clean table!' },
      { it: 'E bravo il giovanotto!', en: 'Well done, young man!' },
    ],
  },
  rosa: {
    fa: [
      { it: 'Scopa! Pulito come il bancone.', en: 'Scopa! Clean as my counter.' },
      { it: 'Scopa! Questa la metto sul conto.', en: 'Scopa! I’ll put it on your tab.' },
    ],
    subisce: [
      { it: 'Ehi, chi ti ha insegnato a pulire così?', en: 'Hey, who taught you to clean like that?' },
      { it: 'Una scopa a me? Ma guarda…', en: 'A scopa on me? Well, look at that…' },
    ],
  },
  maresciallo: {
    fa: [
      { it: 'Scopa. Perquisizione completata.', en: 'Scopa. Search completed.' },
      { it: 'Scopa. Caso chiuso.', en: 'Scopa. Case closed.' },
    ],
    subisce: [
      { it: 'Scopa? Questa va a verbale.', en: 'Scopa? That goes in the report.' },
      { it: 'Interessante. Molto interessante.', en: 'Interesting. Very interesting.' },
    ],
  },
  'zio-toto': {
    fa: [
      { it: 'Scopa! Calcolata al millimetro.', en: 'Scopa! Calculated to the millimetre.' },
      { it: 'Scopa! Il campione non perdona.', en: 'Scopa! The champion shows no mercy.' },
    ],
    subisce: [
      { it: 'Una scopa a me? Fortuna, solo fortuna.', en: 'A scopa on me? Luck, pure luck.' },
      { it: 'Uhm. Questa me la segno.', en: 'Hm. I’ll remember that one.' },
    ],
  },
};
