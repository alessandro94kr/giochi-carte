/* eslint-disable ts-patterns/no-magic-numbers -- partite e punteggi di esempio nei test */
import { describe, expect, it } from 'vitest';
import { OGGETTI, nuoviOggetti, posseduto, quantiPosseduti, scegli, scelto } from './collezione';
import { leggiProgressi, progressiIniziali, registraPartita, registraSfida } from './progressi';

const AVVERSARI = 4;
const iniziali = OGGETTI.filter((o) => !o.sbloccato).length;

describe('collezione', () => {
  it('si parte con un oggetto per categoria, già scelto', () => {
    const p = progressiIniziali();
    expect(quantiPosseduti(p)).toBe(iniziali);
    expect(scelto(p, 'mangiare').id).toBe('caffe');
    expect(p.obiettivo).toBe(11);
  });

  it('battere Peppino sblocca il panino con salsiccia, una volta sola', () => {
    const prima = progressiIniziali();
    const dopo = registraPartita(prima, 0, 'nonno-peppino', true, AVVERSARI);
    expect(nuoviOggetti(prima, dopo).map((o) => o.id)).toContain('panino');
    expect(dopo.novitaCollezione).toBe(true);
    const ancora = registraPartita(dopo, 0, 'nonno-peppino', true, AVVERSARI);
    expect(nuoviOggetti(dopo, ancora).map((o) => o.id)).not.toContain('panino');
  });

  it('gli oggetti restano anche quando la serie si azzera', () => {
    let p = progressiIniziali();
    p = registraPartita(p, 0, 'nonno-peppino', true, AVVERSARI);
    p = registraPartita(p, 0, 'nonno-peppino', true, AVVERSARI);
    p = registraPartita(p, 0, 'nonno-peppino', false, AVVERSARI);
    expect(p.serie).toBe(0);
    expect(posseduto(p, OGGETTI.find((o) => o.id === 'birra')!)).toBe(true);
  });

  it('la sfida del giorno sblocca le carte blu e, con 8 punti, il fiasco', () => {
    const p = registraSfida(progressiIniziali(), '2026-12-17', 8);
    expect(p.collezione).toEqual(expect.arrayContaining(['dorso-blu', 'fiasco']));
  });

  it('non si può scegliere un oggetto bloccato', () => {
    const p = scegli(progressiIniziali(), 'limoncello');
    expect(scelto(p, 'bere').id).toBe('vino');
    const sbloccato = { ...p, collezione: ['limoncello'] };
    expect(scelto(scegli(sbloccato, 'limoncello'), 'bere').id).toBe('limoncello');
  });

  it('un salvataggio di prima della collezione riceve gli oggetti già guadagnati', () => {
    const vecchio = { versione: 1, sbloccati: 3, record: { 'nonno-peppino': { vinte: 2, perse: 0 }, rosa: { vinte: 1, perse: 1 } }, serieMigliore: 2 };
    const p = leggiProgressi({ getItem: () => JSON.stringify(vecchio), setItem: () => undefined });
    expect(p.collezione).toEqual(expect.arrayContaining(['panino', 'tovaglia-verde', 'tovaglia-blu', 'birra']));
    expect(scelto(p, 'tovaglia').id).toBe('tovaglia-rossa');
  });
});
