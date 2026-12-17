import { type Testo, lingua, t } from '@giochi/carte';

/** Testi della pagina HTML (titolo, lavagna ai lati sul desktop), nella lingua corrente. */
const LAVAGNA: Readonly<Record<string, Testo>> = {
  'lavagna-titolo': { it: 'Oggi: Tressette', en: 'Today: Tressette' },
  'lavagna-sotto': { it: 'La più forte:', en: 'Strongest first:' },
  'lavagna-figure': { it: 'Re › C › F', en: 'K › Kn › J' },
  'lavagna-punti': { it: 'A = 1 · 2, 3, figure = ⅓', en: 'A = 1 · 2, 3, faces = ⅓' },
  'lavagna-ultima': { it: 'ultima presa = 1', en: 'last trick = 1' },
};

export function aggiornaPagina(): void {
  document.documentElement.lang = lingua();
  Object.entries(LAVAGNA).forEach(([id, testo]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(testo);
  });
}
