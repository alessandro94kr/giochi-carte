/**
 * Tutti i testi dell'interfaccia del Tressette, in italiano e inglese.
 * Le scene non scrivono mai testi direttamente: li prendono da qui con `t()`.
 * Le scritte sulle carte (FANTE, CAVALLO, RE) restano in italiano: fanno parte del mazzo.
 */
import { type Seme, type Testo, type Valore } from '@giochi/carte';
import type { Accuso } from './regole/accusi';

const SEMI_TESTO: Record<Seme, Testo> = {
  coppe: { it: 'coppe', en: 'cups' },
  denari: { it: 'denari', en: 'coins' },
  spade: { it: 'spade', en: 'swords' },
  bastoni: { it: 'bastoni', en: 'clubs' },
};

/** Le carte del buongioco al plurale: Assi, Due, Tre. */
const NOMI_BUONGIOCO: Partial<Record<Valore, Testo>> = {
  1: { it: 'Assi', en: 'Aces' },
  2: { it: 'Due', en: 'Twos' },
  3: { it: 'Tre', en: 'Threes' },
};

const plurale = (n: number, uno: Testo, molti: Testo): Testo => (n === 1 ? uno : molti);

export const TESTI = {
  caricamento: { it: 'Caricamento…', en: 'Loading…' },
  /** Fa parte del nome del gioco su CrazyGames ("Tressette: Italian Card Game"): uguale in tutte le lingue. */
  sottotitolo: { it: 'Italian Card Game', en: 'Italian Card Game' },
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
  accusi: (attivi: boolean): Testo => ({ it: `Accusi: ${attivi ? 'sì' : 'no'}`, en: `Declarations: ${attivi ? 'on' : 'off'}` }),

  // Tavolo.
  tu: { it: 'TU', en: 'YOU' },
  sfidaBarra: { it: 'SFIDA\ndel giorno', en: 'DAILY\nchallenge' },
  barraMano: (mano: number, a: number, b: number, obiettivo: number): Testo => ({
    it: `MANO ${mano}\npartita ${a}–${b} · a ${obiettivo}`,
    en: `HAND ${mano}\nmatch ${a}–${b} · to ${obiettivo}`,
  }),
  piuForte: { it: 'Più forte:', en: 'Strongest:' },
  /** Nomi corti nell'ordine di presa 3, 2, A, Re, C, F, 7…4. */
  promemoria: { it: '3 › 2 › A › Re › C › F › 7 › 6 › 5 › 4', en: '3 › 2 › A › 10 › 9 › 8 › 7 › 6 › 5 › 4' },
  prese: (n: number): Testo => plurale(n, { it: '1 presa', en: '1 trick' }, { it: `${n} prese`, en: `${n} tricks` }),
  toccaATe: { it: 'Tocca a te', en: 'Your turn' },
  rispondi: { it: 'Rispondi', en: 'Your reply' },
  aiuto: { it: 'Aiuto', en: 'Hint' },
  annulla: { it: 'Annulla', en: 'Undo' },
  fineMano: (n: number): Testo => ({ it: `Fine mano ${n}`, en: `End of hand ${n}` }),
  questaMano: { it: 'Questa mano', en: 'This hand' },
  partita: { it: 'Partita', en: 'Match' },
  siVinceA: (n: number): Testo => ({ it: `Si vince a ${n} punti`, en: `First to ${n} points wins` }),
  prossimaMano: { it: 'Prossima mano', en: 'Next hand' },
  haiVinto: { it: 'Hai vinto!', en: 'You won!' },
  haiPerso: { it: 'Hai perso', en: 'You lost' },
  vittorieDiFila: (n: number): Testo => ({ it: `${n} vittorie di fila!`, en: `${n} wins in a row!` }),
  sbloccato: { it: 'Sbloccato!', en: 'Unlocked!' },
  osteria: (n: number, totale: number): Testo => ({ it: `La tua osteria · ${n}/${totale}`, en: `Your tavern · ${n}/${totale}` }),
  nuovo: { it: 'Nuovo!', en: 'New!' },
  titoloOsteria: { it: 'La tua osteria', en: 'Your tavern' },
  spiegaOsteria: { it: 'Vinci per sbloccare. Tocca per scegliere.', en: 'Win to unlock. Tap to choose.' },
  categorie: {
    tovaglia: { it: 'Tovaglia', en: 'Tablecloth' },
    dorso: { it: 'Carte', en: 'Cards' },
    mangiare: { it: 'Da mangiare', en: 'Food' },
    bere: { it: 'Da bere', en: 'Drinks' },
  },
  inUso: { it: 'in tavola', en: 'on the table' },
  fatto: { it: 'Fatto', en: 'Done' },
  nuovoAvversario: (nome: Testo): Testo => ({ it: `Nuovo avversario: ${nome.it}!`, en: `New opponent: ${nome.en}!` }),
  rivincita: { it: 'Rivincita', en: 'Rematch' },
  menu: { it: 'Menu', en: 'Menu' },
  miglioreDiOggi: (n: number): Testo => ({ it: `Migliore di oggi: ${n} punti`, en: `Today's best: ${n} points` }),
  giorniDiFila: (n: number): Testo => {
    const g = plurale(n, { it: 'giorno', en: 'day' }, { it: 'giorni', en: 'days' });
    return { it: `${n} ${g.it} di fila · domani carte nuove`, en: `${n}-${g.en} streak · new cards tomorrow` };
  },
  riprova: { it: 'Riprova', en: 'Try again' },
  accusiTitolo: { it: 'Accusi', en: 'Declarations' },
  /** Riga del riepilogo accusi: "Tu: napoletana di coppe (3)". */
  accuso: (chi: Testo, a: Accuso): Testo => {
    const punti = `(+${a.punti})`;
    if (a.tipo === 'napoletana') {
      const seme = SEMI_TESTO[a.carte[0]!.seme];
      return { it: `${chi.it}: napoletana di ${seme.it} ${punti}`, en: `${chi.en}: ${seme.en} napoletana ${punti}` };
    }
    const nome = NOMI_BUONGIOCO[a.carte[0]!.valore] ?? { it: '', en: '' };
    return { it: `${chi.it}: ${a.carte.length} ${nome.it} ${punti}`, en: `${chi.en}: ${a.carte.length} ${nome.en} ${punti}` };
  },
  accusiSpiegazione: { it: 'Punti extra per le combinazioni in mano', en: 'Bonus points for card combos in hand' },
  accusiCompresi: { it: 'Accusi compresi', en: 'Incl. declarations' },
  tuMinuscolo: { it: 'Tu', en: 'You' },

  // Pausa e regole.
  pausa: { it: 'Pausa', en: 'Paused' },
  riprendi: { it: 'Riprendi', en: 'Resume' },
  menuSalva: { it: 'Menu (si salva)', en: 'Menu (saved)' },
  abbandona: { it: 'Abbandona la partita', en: 'Quit this game' },
  confermaAbbandona: { it: 'Sicuro? Conta come persa', en: 'Sure? It counts as a loss' },
  comeSiGioca: (i: number, n: number): Testo => ({ it: `Come si gioca · ${i}/${n}`, en: `How to play · ${i}/${n}` }),
  indietro: { it: 'Indietro', en: 'Back' },
  avanti: { it: 'Avanti', en: 'Next' },
  siGioca: { it: 'Si gioca!', en: 'Let’s play!' },
  manoDiProva: { it: 'Mano di prova con Peppino', en: 'Practice hand with Peppino' },
  piuForteDebole: { it: 'più forte  ←                      →  più debole', en: 'strongest  ←                      →  weakest' },
} as const;

/** Le cinque pagine delle regole. */
export const PAGINE_REGOLE = [
  {
    titolo: { it: 'Lo scopo', en: 'The goal' },
    testo: {
      it: 'Si gioca in due con il mazzo italiano da 40 carte: quattro semi (coppe, denari, spade, bastoni) dall’Asso al Re. Vince chi arriva per primo ai punti della partita (21, o 11 o 31 se lo scegli nel menu), sommando più mani.',
      en: 'Two players, the 40-card Italian deck: four suits (cups, coins, swords, clubs), from Ace to 10 (the King). Win the match by reaching the target score first (21, or 11 or 31 from the menu), over several hands.',
    },
  },
  {
    titolo: { it: 'Chi prende', en: 'Who wins the trick' },
    testo: {
      it: 'Uno gioca una carta, l’altro risponde. Prende la carta più forte del seme uscito per primo. Attenzione: nel Tressette la più forte è il 3, poi il 2, poi l’Asso e le figure.',
      en: 'One player leads a card, the other replies. The highest card of the suit led wins. Careful: in Tressette the 3 is the strongest, then the 2, then the Ace and the face cards.',
    },
  },
  {
    titolo: { it: 'Rispondere al seme', en: 'Follow suit' },
    testo: {
      it: 'Se hai carte del seme uscito devi giocarne una (le altre diventano grigie). Se non ne hai, puoi giocare qualsiasi carta, ma non prendi: non c’è briscola. Qui sotto: esce il 5 di spade, l’Asso di spade prende; il 3 di bastoni no.',
      en: 'If you have the suit led you must play it (the other cards turn grey). If not, play any card, but you can’t win the trick: there are no trumps. Below: the 5 of swords is led, the Ace of swords wins; the 3 of clubs doesn’t.',
    },
  },
  {
    titolo: { it: 'I punti', en: 'Scoring' },
    testo: {
      it: 'Asso: 1 punto. 2, 3, Re, Cavallo e Fante: ⅓ di punto. Le altre carte: niente. Chi fa l’ultima presa guadagna 1 punto in più. In ogni mano ci sono 11 punti.',
      en: 'Ace: 1 point. 2, 3 and the face cards 8, 9, 10 (Jack, Knight, King): ⅓ point each. Other cards: nothing. The last trick is worth 1 extra point. Each hand has 11 points in total.',
    },
  },
  {
    titolo: { it: 'La pesca', en: 'Drawing' },
    testo: {
      it: 'Dopo ogni presa si pesca una carta dal mazzo: prima chi ha preso. La carta pescata si mostra all’avversario, quindi ricordatela! Finito il mazzo si giocano le carte rimaste. Variante “Accusi” (menu): Asso, 2 e 3 dello stesso seme o tre Assi, 2 o 3 valgono punti extra.',
      en: 'After each trick both players draw a card, the winner first. Drawn cards are shown to the opponent, so remember them! When the deck runs out, play the cards left in hand. “Declarations” option (menu): Ace, 2 and 3 of one suit, or three Aces, 2s or 3s, score bonus points.',
    },
  },
] as const satisfies readonly { titolo: Testo; testo: Testo }[];

/** Consigli del tutorial: ciascuno compare una volta sola, se gli aiuti sono attivi. */
export const CONSIGLI = {
  uscita: {
    it: 'Tocca a te: gioca una carta qualsiasi. Prende la più forte del seme uscito: 3, poi 2, Asso, Re, Cavallo, Fante, 7… fino al 4.',
    en: 'Your turn: play any card. The highest card of the suit led wins: 3, then 2, Ace, 10, 9, 8, 7… down to 4.',
  },
  rispondi: {
    it: 'Devi rispondere con lo stesso seme: le altre carte sono grigie. Le carte con il pallino verde prendono.',
    en: 'You must follow suit: the other cards are greyed out. Cards with a green dot win the trick.',
  },
  liscio: {
    it: 'Non hai carte di quel seme: puoi giocare quello che vuoi, ma non prendi. Scarta una carta che non vale punti.',
    en: 'You don’t have that suit: play anything, but you can’t win this trick. Throw away a card worth no points.',
  },
  punti: {
    it: 'Presa! L’Asso vale 1 punto; 2, 3 e figure valgono ⅓. Le altre carte non valgono niente.',
    en: 'Trick won! Aces are worth 1 point; 2s, 3s and face cards ⅓. Other cards are worth nothing.',
  },
  pesca: {
    it: 'Dopo ogni presa si pesca. La carta pescata dall’avversario si mostra grande, poi si gira e va nella sua mano: ricordatela!',
    en: 'After each trick you both draw. Your opponent’s card is shown big, then turned over into their hand: remember it!',
  },
  ultima: {
    it: 'Il mazzo è finito: ora chi fa l’ultima presa guadagna 1 punto in più.',
    en: 'The deck is empty: whoever takes the last trick gets 1 extra point.',
  },
} as const satisfies Record<string, Testo>;
export type Consiglio = keyof typeof CONSIGLI;

/** Mano di prova guidata: la prima partita, con l'avversario che spiega mentre si gioca. */
export const GUIDA = {
  barra: { it: 'MANO\ndi prova', en: 'PRACTICE\nhand' },
  benvenuto: {
    it: 'Benvenuto all’osteria! Facciamo una mano di prova: ti spiego io mentre giochi. Si gioca a prese: uno butta una carta, l’altro risponde.',
    en: 'Welcome to the tavern! Let’s play a practice hand: I’ll explain as we go. It’s a trick-taking game: one player leads a card, the other replies.',
  },
  ordine: {
    it: 'Prende la carta più forte del seme uscito per primo. Ma attento: il 3 è la più forte, poi il 2, l’Asso e il Re. L’ordine è scritto qui sopra il tavolo.',
    en: 'The highest card of the suit led wins. But careful: the 3 is the strongest, then the 2, the Ace and the 10. The order is written just above the table.',
  },
  fine: (mio: number, suo: number, obiettivo: number): Testo => ({
    it: `Mano finita: tu ${mio}, io ${suo}. Una partita vera si gioca su più mani, finché qualcuno arriva a ${obiettivo} punti. Ora sai tutto: giochiamo sul serio?`,
    en: `Hand over: you ${mio}, me ${suo}. A real match goes on over several hands until someone reaches ${obiettivo} points. Now you know it all: shall we play for real?`,
  }),
  titoloFine: { it: 'Pronto!', en: 'You’re ready!' },
} as const;
