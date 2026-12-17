import { type Testo, lingua, t } from '@giochi/carte';

/** Testi della pagina HTML (lavagna ai lati sul desktop), nella lingua corrente. */
const LAVAGNA: Readonly<Record<string, Testo>> = {
  'lavagna-titolo': { it: 'Oggi: Scopa', en: 'Today: Scopa' },
  'lavagna-sotto': { it: 'Prendi la carta uguale', en: 'Take the matching card' },
  'lavagna-somma': { it: 'o la somma:', en: 'or cards that add up:' },
  'lavagna-punti': { it: '1 punto per:', en: '1 point for:' },
  'lavagna-voci1': { it: 'carte · denari', en: 'cards · coins' },
  'lavagna-voci2': { it: 'settebello · primiera', en: 'settebello · primiera' },
  'lavagna-voci3': { it: 'ogni scopa!', en: 'every scopa!' },
};

export function aggiornaPagina(): void {
  document.documentElement.lang = lingua();
  Object.entries(LAVAGNA).forEach(([id, testo]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(testo);
  });
}
