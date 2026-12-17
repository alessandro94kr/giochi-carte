import { type Carta } from '@giochi/carte';
import { type PartitaDue } from './partita';
import { forza, terzi } from './tressette';

/**
 * IA di base, da migliorare: se risponde prova a prendere col minimo indispensabile,
 * altrimenti scarta la carta che vale meno; se esce, gioca la carta più debole.
 */
export function sceltaIA(p: PartitaDue, io: number): Carta {
  const opzioni = p.giocabili(io);
  const piuDebole = (cs: Carta[]) =>
    [...cs].sort((a, b) => terzi(a) - terzi(b) || forza(a) - forza(b))[0]!;

  const uscita = p.tavolo[0]?.carta;
  if (!uscita) return piuDebole(opzioni);

  const prendenti = opzioni.filter((c) => c.seme === uscita.seme && forza(c) > forza(uscita));
  if (prendenti.length > 0 && terzi(uscita) > 0) {
    return [...prendenti].sort((a, b) => forza(a) - forza(b))[0]!;
  }
  return piuDebole(opzioni);
}
