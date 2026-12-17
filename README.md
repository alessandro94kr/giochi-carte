# Giochi di carte

Giochi di carte italiani per browser, pensati per [CrazyGames](https://www.crazygames.com/): prima il **Tressette**, poi Briscola e Scopa sullo stesso codice.

Stack: [Phaser 4](https://phaser.io/) + TypeScript + Vite, monorepo con npm workspaces.

## Struttura

```
packages/
  carte/        mazzo da 40 carte, mescolata con seme, distribuzione e grafica delle carte
                (SVG originali in src/grafica.ts, texture Phaser in src/phaser.ts)
  crazygames/   involucro dell'SDK CrazyGames v3; fuori da CrazyGames le chiamate non fanno nulla
games/
  tressette/    il gioco: regole (src/regole), IA, scene Phaser (src/scenes)
```

Un nuovo gioco (es. `games/briscola`) si crea copiando `games/tressette`, tenendo le scene e riscrivendo `src/regole`.

## Comandi

```bash
npm install
npm run dev        # Tressette in sviluppo su http://localhost:5173
npm test           # test delle regole (Vitest)
npm run typecheck
npm run build      # build in games/tressette/dist, da zippare per CrazyGames / itch.io
```

## Stato

- Tressette a due giocatori con pesca, contro un'IA semplice.
- Tema "osteria italiana": tovaglia a quadri, tazzina e bicchiere di vino, avversari con ritratto e battute (`packages/carte/src/personaggi.ts`, testi già anche in inglese). Primo avversario: Nonno Peppino. Mano a ventaglio, animazioni di giocata e presa, schermate di inizio e fine.
- Partita a 21 punti su più smazzate (`regole/incontro.ts`), con riepilogo tra una mano e l'altra.
- Suoni sintetizzati con Web Audio (`packages/carte/src/suoni.ts`): carta, presa, mischiata, brusio del bar, vittoria e sconfitta; tasto per togliere l'audio, scelta salvata.
- Grafica delle carte originale (stile napoletano semplificato), disegnata in SVG dal codice: nessun asset di terzi, quindi nessun problema di licenza. Le figure hanno il nome scritto (Fante, Cavallo, Re); 6 e 9 sono sottolineati.
- SDK CrazyGames: caricamento, `gameplayStart/Stop`, `happytime` alla vittoria, pubblicità midgame su "Nuova partita" (audio sospeso durante lo spot).

## Prossimi passi

- Animazioni delle carte (distribuzione, giocata, presa).
- IA più forte (memoria delle carte uscite), accuso/napoletana, Tressette a 4.
- Salvataggio statistiche con l'SDK, suoni, schermata regole.
