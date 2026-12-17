/**
 * Font del gioco: Gelasio (OFL-1.1), incluso nel pacchetto invece di contare su Georgia,
 * che su Android e Linux spesso non c'è. Ha le stesse misure di Georgia, quindi l'impaginazione non cambia.
 */
import '@fontsource/gelasio/400.css';
import '@fontsource/gelasio/400-italic.css';
import '@fontsource/gelasio/700.css';
import '@fontsource/gelasio/700-italic.css';

const VARIANTI = ['400 20px Gelasio', 'italic 400 20px Gelasio', '700 20px Gelasio', 'italic 700 20px Gelasio'];
/** Lettere che obbligano il browser a scaricare il sottoinsieme latino (accenti compresi). */
const CAMPIONE = 'Tressette àèìòù 10';

/**
 * Carica le varianti usate dai testi. Le carte (SVG disegnati come immagini) non lo usano:
 * su iPhone un font dentro un SVG-immagine non fa in tempo a caricarsi e i numeri sparivano.
 * Se qualcosa va storto si gioca con il font di ripiego: non blocca mai l'avvio.
 */
export async function caricaFont(): Promise<void> {
  try {
    await Promise.all(VARIANTI.map((variante) => document.fonts.load(variante, CAMPIONE)));
  } catch {
    // Font di ripiego (Georgia o serif): il gioco resta usabile.
  }
}
