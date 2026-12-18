# Giochi di carte

Giochi di carte italiani per browser, pensati per [CrazyGames](https://www.crazygames.com/): **Tressette** e **Scopa** (giochi separati, stesso codice di base), poi la Briscola.

Stack: [Phaser 4](https://phaser.io/) + TypeScript + Vite, monorepo con npm workspaces.

## Struttura

```
packages/
  carte/        mazzo da 40 carte, mescolata con seme, distribuzione e grafica delle carte
                (SVG originali in src/grafica.ts, texture Phaser in src/phaser.ts)
  crazygames/   involucro dell'SDK CrazyGames v3; fuori da CrazyGames le chiamate non fanno nulla
games/
  tressette/    il gioco: regole (src/regole), IA, scene Phaser (src/scenes)
  scopa/        la Scopa: stesso impianto (regole, IA, scene), stessi personaggi e osteria
```

Un nuovo gioco (es. `games/briscola`) si crea copiando `games/tressette`, tenendo le scene e riscrivendo `src/regole`.

## Comandi

```bash
npm install
npm run dev        # Tressette in sviluppo su http://localhost:5173
npm test           # test delle regole (Vitest)
npm run typecheck
npm run build      # build in games/tressette/dist, da zippare per CrazyGames / itch.io
npm run dev:scopa  # la Scopa in sviluppo
npm run build:scopa # build in games/scopa/dist
```

## Stato

- Tressette a due giocatori con pesca; la carta pescata si mostra all'avversario e resta scoperta nella sua mano.
- Quattro avversari da sbloccare in ordine (Nonno Peppino, Rosa la barista, il Maresciallo, Zio Totò) con IA a quattro livelli (`regole/ia.ts`): principiante, memoria delle carte uscite, carte mostrate e semi mancanti, finale calcolato esatto.
- Progressi salvati con il modulo Data dell'SDK (fuori da CrazyGames: localStorage): sblocchi, record per avversario, vittorie di fila, partita in corso tra una mano e l'altra, sfida del giorno (`src/progressi.ts`).
- Sfida del giorno: una mano contro Zio Totò con lo stesso mazzo per tutti, migliore del giorno e giorni di fila.
- Prima partita: una mano di prova con Peppino che spiega mentre si gioca (si può ripetere dall'ultima pagina delle regole).
- Aiuti per chi non conosce il gioco (disattivabili): regole in 5 pagine, consigli che compaiono una volta, promemoria dell'ordine di presa, pallino verde sulle carte che prendono, carta vincente evidenziata, "+⅓" a ogni presa.
- Pausa (Riprendi, Regole, Menu); Aiuto (carta suggerita) e Annulla (riprende l'ultima carta) con pubblicità facoltativa, una volta ciascuno per mano; partita a 11 (predefinita), 21 o 31 punti, sul telefono primo tocco solleva e secondo gioca.
- "La tua osteria": 16 oggetti da sbloccare giocando (tovaglie, dorsi delle carte, da mangiare e da bere sul tavolo), annunciati quando si guadagnano; logica in `games/tressette/src/collezione.ts`, disegni in `scenes/decorazioni.ts`.
- Tema "osteria italiana": tovaglia a quadri, tazzina e bicchiere di vino, avversari con ritratto e battute (`packages/carte/src/personaggi.ts`, testi già anche in inglese). Primo avversario: Nonno Peppino. Mano a ventaglio, animazioni di giocata e presa, schermate di inizio e fine.
- Partita a 21 punti su più smazzate (`regole/incontro.ts`), con riepilogo tra una mano e l'altra.
- Suoni sintetizzati con Web Audio (`packages/carte/src/suoni.ts`): carta, presa, mischiata, brusio del bar, vittoria e sconfitta; tasto per togliere l'audio, scelta salvata.
- Grafica delle carte originale (stile napoletano semplificato), disegnata in SVG dal codice: nessun asset di terzi, quindi nessun problema di licenza. Le figure hanno il nome scritto (Fante, Cavallo, Re); 6 e 9 sono sottolineati.
- Italiano e inglese (`src/testi.ts`, `packages/carte/src/lingua.ts`): lingua scelta dal browser, cambiabile dal menu e salvata.
- Variante "Accusi" dal menu (`regole/accusi.ts`): napoletana (A-2-3 dello stesso seme, +1 per ogni carta in più della scala) e buongioco (tre o quattro Assi, Due o Tre). Non vale nella sfida del giorno.
- Font Gelasio (OFL, stesse misure di Georgia) incluso nel pacchetto, anche dentro gli SVG delle carte; testi disegnati alla risoluzione reale dello schermo.
- Desktop orizzontale: ai lati della scena verticale c'è il muro dell'osteria con la lavagna (ordine di presa e punti) e la mensola delle bottiglie (`index.html`).
- SDK CrazyGames: `muteAudio` e `addSettingsChangeListener` rispettati, testo non selezionabile, audio ripreso al primo tocco su iOS, avvio anche se l'SDK non risponde entro 5 s. Caricamento, `gameplayStart/Stop`, `happytime` alla vittoria, pubblicità midgame su "Nuova partita" (audio sospeso durante lo spot).

## Scopa

- Scopa a due giocatori: 3 carte a testa e 4 in tavola, presa della carta uguale (obbligatoria se c'è) o della somma, scopa, a fine mano il resto del tavolo a chi ha preso per ultimo. Con tre o quattro Re in tavola all'inizio si rimescola.
- Punti: carte, denari, Settebello, primiera, scope; riepilogo di fine mano voce per voce, con una riga di spiegazione per chi non conosce il gioco. Partita a 11 (o 16, 21 dal menu).
- Stessi quattro avversari del Tressette con IA a quattro livelli (`games/scopa/src/regole/ia.ts`): principiante, presa migliore senza lasciare scope facili, memoria delle carte uscite, finale esatto all'ultima distribuzione. Battute apposta per le scope.
- Per chi impara: mano di prova con Peppino (mazzo preparato: al primo giro c'è una presa uguale e una con la somma), anteprima di cosa prende ogni carta (carte illuminate in tavola e "7 prende 3 + 4"), pallino verde sulle carte che prendono e dorato su quelle che fanno scopa, scelta a figure quando una carta prende in più modi, regole in 6 pagine con le carte disegnate.
- Come nel Tressette: sfida del giorno, Aiuto e Annulla con pubblicità facoltativa, pausa, salvataggi (`scopa:progressi`), italiano e inglese, lavagna ai lati sul desktop.

## Prossimi passi

- Tressette a 4 (in coppia).
- Altre lingue (es. spagnolo, croato) aggiungendo una colonna in `testi.ts`.
- Impaginazione davvero orizzontale per il desktop, se i dati di CrazyGames lo chiedono.
- Copertine e trailer di bozza in `/mnt/project-files/grafica/` (copertine/, trailer/).
