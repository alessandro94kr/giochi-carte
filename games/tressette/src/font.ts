/**
 * Font del gioco: Gelasio (OFL-1.1), incluso nel pacchetto invece di contare su Georgia,
 * che su Android e Linux spesso non c'è. Ha le stesse misure di Georgia, quindi l'impaginazione non cambia.
 */
import '@fontsource/gelasio/400.css';
import '@fontsource/gelasio/400-italic.css';
import '@fontsource/gelasio/700.css';
import '@fontsource/gelasio/700-italic.css';
import urlGrassetto from '@fontsource/gelasio/files/gelasio-latin-700-normal.woff2?url';
import { impostaFontSvg } from '@giochi/carte/phaser';

const VARIANTI = ['400 20px Gelasio', 'italic 400 20px Gelasio', '700 20px Gelasio', 'italic 700 20px Gelasio'];
/** Lettere che obbligano il browser a scaricare il sottoinsieme latino (accenti compresi). */
const CAMPIONE = 'Tressette àèìòù 10';

function comeDataUrl(dati: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lettore = new FileReader();
    lettore.onload = () => resolve(String(lettore.result));
    lettore.onerror = () => reject(lettore.error ?? new Error('lettura del font non riuscita'));
    lettore.readAsDataURL(dati);
  });
}

/**
 * Carica le varianti usate dai testi e prepara il grassetto per gli SVG delle carte.
 * Se qualcosa va storto si gioca con il font di ripiego: non blocca mai l'avvio.
 */
export async function caricaFont(): Promise<void> {
  try {
    await Promise.all(VARIANTI.map((variante) => document.fonts.load(variante, CAMPIONE)));
    const risposta = await fetch(urlGrassetto);
    const dataUrl = await comeDataUrl(await risposta.blob());
    impostaFontSvg(`@font-face{font-family:Gelasio;font-weight:700;src:url(${dataUrl}) format('woff2');}`);
  } catch {
    // Font di ripiego (Georgia o serif): il gioco resta usabile.
  }
}
