# Giochi di carte

Giochi di carte italiani per browser, pensati per [CrazyGames](https://www.crazygames.com/): prima il **Tressette**, poi Briscola e Scopa sullo stesso codice.

Stack: [Phaser 4](https://phaser.io/) + TypeScript + Vite, monorepo con npm workspaces.

## Struttura

```
packages/
  carte/        mazzo da 40 carte, mescolata con seme, distribuzione (condiviso da tutti i giochi)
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

- Tressette a due giocatori con pesca, contro un'IA semplice. Carte disegnate con forme e testo: le immagini vere arriveranno dopo.
- SDK CrazyGames: caricamento, `gameplayStart/Stop`, `happytime` alla vittoria, pubblicità midgame su "Gioca ancora".

## Prossimi passi

- Grafica delle carte (mazzo napoletano o piacentino, libero da diritti) e animazioni.
- IA più forte (memoria delle carte uscite), accuso/napoletana, Tressette a 4.
- Salvataggio statistiche con l'SDK, suoni, schermata regole.
