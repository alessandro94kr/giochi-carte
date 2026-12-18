/* eslint-disable ts-patterns/no-magic-numbers -- frequenze, durate e volumi della sintesi sonora: dati di sound design, non logica */
/**
 * Suoni dei giochi di carte, sintetizzati con Web Audio: nessun file audio, nessuna licenza,
 * peso zero. Il contesto audio parte al primo tocco del giocatore (regola dei browser).
 */

const CHIAVE_MUTO = 'giochi-carte:muto';
const NOTE: Record<string, number> = {
  D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5,
};

let ctx: AudioContext | null = null;
let uscita: GainNode | null = null;
let rumore: AudioBuffer | null = null;
let ambiente: { sorgente: AudioBufferSourceNode; timer: number } | null = null;
let muto = leggiMuto();
/** Muto imposto dalla piattaforma (impostazione muteAudio di CrazyGames): vince sulla scelta del giocatore. */
let mutoPiattaforma = false;
/** Audio sospeso per un momento (pubblicità). */
let sospeso = false;

function volume(): number {
  return muto || mutoPiattaforma || sospeso ? 0 : 1;
}

function applicaVolume(): void {
  if (ctx && uscita) uscita.gain.setTargetAtTime(volume(), ctx.currentTime, 0.05);
}

/**
 * iOS sospende l'audio quando si cambia app o arriva una chiamata, e lo lascia riprendere
 * solo dentro un gesto del giocatore: a ogni tocco si prova a riprenderlo.
 */
function installaRipresa(c: AudioContext): void {
  const riprendi = (): void => {
    if (c.state !== 'running') void c.resume();
  };
  ['touchend', 'pointerup', 'keydown'].forEach((evento) => document.addEventListener(evento, riprendi, { passive: true }));
}

function leggiMuto(): boolean {
  try {
    return localStorage.getItem(CHIAVE_MUTO) === '1';
  } catch {
    return false;
  }
}

function prepara(): { c: AudioContext; out: GainNode; noise: AudioBuffer } | null {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    uscita = ctx.createGain();
    uscita.gain.value = volume();
    uscita.connect(ctx.destination);
    installaRipresa(ctx);
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const dati = rumore.getChannelData(0);
    dati.forEach((_, i) => {
      dati[i] = Math.random() * 2 - 1;
    });
  }
  if (!uscita || !rumore) return null;
  return { c: ctx, out: uscita, noise: rumore };
}

/** Raffica di rumore filtrato: la base di carte, prese e mischiate. */
function fruscio(ritardo: number, frequenza: number, durata: number, volume: number): void {
  const a = prepara();
  if (!a) return;
  const { c, out, noise } = a;
  const t = c.currentTime + ritardo;
  const src = c.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const filtro = c.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = frequenza * (0.85 + Math.random() * 0.3);
  filtro.Q.value = 0.9;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + durata);
  src.connect(filtro).connect(g).connect(out);
  src.start(t, Math.random() * 0.5, durata + 0.05);
}

/** Nota pizzicata (tipo mandolino), con tremolo opzionale. */
function nota(ritardo: number, frequenza: number, durata: number, volume: number, forma: OscillatorType = 'triangle'): void {
  const a = prepara();
  if (!a) return;
  const { c, out } = a;
  const t = c.currentTime + ritardo;
  const osc = c.createOscillator();
  osc.type = forma;
  osc.frequency.value = frequenza;
  const filtro = c.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.value = 2400;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + durata);
  osc.connect(filtro).connect(g).connect(out);
  osc.start(t);
  osc.stop(t + durata + 0.05);
}

function tremolo(ritardo: number, frequenza: number, colpi: number, volume: number): void {
  Array.from({ length: colpi }).forEach((_, i) => nota(ritardo + i * 0.055, frequenza, 0.12, volume * (1 - i / (colpi * 1.6))));
}

function tintinnio(): void {
  nota(0, 2793, 0.25, 0.05, 'sine');
  nota(0.004, 4186, 0.18, 0.03, 'sine');
}

export const suoni = {
  /** Da chiamare al primo tocco: sblocca l'audio nei browser. */
  sblocca(): void {
    const a = prepara();
    if (a && a.c.state === 'suspended') void a.c.resume();
  },

  /** Scelta del giocatore (tasto audio). */
  get muto(): boolean {
    return muto;
  },

  /** Vero se in questo momento non si sente nulla, per scelta del giocatore o della piattaforma. */
  get silenzioso(): boolean {
    return muto || mutoPiattaforma;
  },

  /** Impostazione della piattaforma: se è attiva, il tasto audio del gioco non può riaccendere il suono. */
  setMutoPiattaforma(valore: boolean): void {
    mutoPiattaforma = valore;
    applicaVolume();
  },

  setMuto(valore: boolean): void {
    muto = valore;
    try {
      localStorage.setItem(CHIAVE_MUTO, valore ? '1' : '0');
    } catch {
      // archiviazione non disponibile: pazienza, vale solo per questa sessione
    }
    applicaVolume();
  },

  /** Mette in pausa l'audio senza cambiare la scelta del giocatore (es. durante la pubblicità). */
  sospendi(valore: boolean): void {
    sospeso = valore;
    applicaVolume();
  },

  carta: (): void => fruscio(0, 2600, 0.14, 0.5),

  presa(): void {
    fruscio(0, 1400, 0.1, 0.55);
    fruscio(0.05, 1800, 0.1, 0.45);
    nota(0.02, 110, 0.12, 0.25, 'sine');
  },

  mischia(): void {
    Array.from({ length: 16 }).forEach((_, i) => fruscio(i * 0.032, 3200, 0.06, 0.32 * (1 - i / 24)));
    fruscio(0.55, 1500, 0.12, 0.45);
  },

  vittoria(): void {
    ['C5', 'E5', 'G5'].forEach((n, i) => tremolo(i * 0.32, NOTE[n]!, 5, 0.22));
    tremolo(0.96, NOTE.C6!, 10, 0.24);
  },

  /** Piccola fanfara per una scopa (tavolo pulito): più corta della vittoria. */
  scopa(): void {
    fruscio(0, 1400, 0.1, 0.55);
    ['E5', 'G5', 'C6'].forEach((n, i) => tremolo(0.12 + i * 0.13, NOTE[n]!, 3, 0.18));
  },

  sconfitta(): void {
    ['G4', 'F4', 'E4', 'D4'].forEach((n, i) => nota(i * 0.38, NOTE[n]!, i === 3 ? 0.9 : 0.34, 0.14, 'sawtooth'));
  },

  /** Brusio del bar in sottofondo, con qualche tintinnio di tazzine. */
  avviaAmbiente(): void {
    const a = prepara();
    if (!a || ambiente) return;
    const { c, out, noise } = a;
    const src = c.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = 0.25;
    const filtro = c.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 420;
    const g = c.createGain();
    g.gain.value = 0.045;
    src.connect(filtro).connect(g).connect(out);
    src.start();
    const prossimo = (): number =>
      window.setTimeout(() => {
        tintinnio();
        if (ambiente) ambiente.timer = prossimo();
      }, 4000 + Math.random() * 7000);
    ambiente = { sorgente: src, timer: prossimo() };
  },

  fermaAmbiente(): void {
    if (!ambiente) return;
    ambiente.sorgente.stop();
    window.clearTimeout(ambiente.timer);
    ambiente = null;
  },
};
