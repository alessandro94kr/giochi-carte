import { impostaLingua, linguaDelBrowser } from '@giochi/carte';
import { crazy } from '@giochi/crazygames';
import { aggiornaPagina } from '../pagina';
import { type Progressi, leggiProgressi, progressiIniziali, salvaProgressi } from '../progressi';

/**
 * Progressi del giocatore condivisi tra le scene. Si leggono una volta, dopo l'avvio dell'SDK
 * (che precarica i dati salvati), e si salvano a ogni cambiamento.
 */
let corrente: Progressi = progressiIniziali();

export const stato = {
  carica(): void {
    corrente = leggiProgressi(crazy.archivio);
    impostaLingua(corrente.lingua ?? linguaDelBrowser(crazy.lingue));
    aggiornaPagina();
  },

  get progressi(): Progressi {
    return corrente;
  },

  aggiorna(cambia: (p: Progressi) => Progressi): Progressi {
    corrente = cambia(corrente);
    salvaProgressi(crazy.archivio, corrente);
    return corrente;
  },
};
