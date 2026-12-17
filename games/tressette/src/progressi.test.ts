/* eslint-disable ts-patterns/no-magic-numbers -- date e punteggi di esempio nei test */
import { describe, expect, it } from 'vitest';
import {
  giornoDi,
  leggiProgressi,
  miglioreDiOggi,
  progressiIniziali,
  registraPartita,
  registraSfida,
  salvaProgressi,
  semeDelGiorno,
} from './progressi';

const memoria = (): { getItem(k: string): string | null; setItem(k: string, v: string): void } => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

describe('progressi', () => {
  it('vincere contro l’ultimo sbloccato sblocca il prossimo', () => {
    let p = progressiIniziali();
    p = registraPartita(p, 0, 'nonno', true, 4);
    expect(p.sbloccati).toBe(2);
    p = registraPartita(p, 0, 'nonno', true, 4);
    expect(p.sbloccati).toBe(2);
    expect(p.record.nonno).toEqual({ vinte: 2, perse: 0 });
    expect(p.serie).toBe(2);
  });

  it('una sconfitta azzera la serie ma non il record migliore', () => {
    let p = registraPartita(progressiIniziali(), 0, 'nonno', true, 4);
    p = registraPartita(p, 1, 'rosa', false, 4);
    expect(p.serie).toBe(0);
    expect(p.serieMigliore).toBe(1);
    expect(p.record.rosa).toEqual({ vinte: 0, perse: 1 });
  });

  it('non sblocca oltre l’ultimo avversario', () => {
    const p = registraPartita({ ...progressiIniziali(), sbloccati: 4 }, 3, 'toto', true, 4);
    expect(p.sbloccati).toBe(4);
  });

  it('salva e rilegge, e un salvataggio rovinato riparte da zero', () => {
    const a = memoria();
    salvaProgressi(a, { ...progressiIniziali(), sbloccati: 3 });
    expect(leggiProgressi(a).sbloccati).toBe(3);
    a.setItem('tressette:progressi', '{rotto');
    expect(leggiProgressi(a).sbloccati).toBe(1);
  });

  it('la sfida tiene il migliore del giorno e conta i giorni di fila', () => {
    let p = registraSfida(progressiIniziali(), '2026-12-16', 5);
    p = registraSfida(p, '2026-12-17', 4);
    p = registraSfida(p, '2026-12-17', 7);
    expect(miglioreDiOggi(p, '2026-12-17')).toBe(7);
    expect(p.sfida.giorniDiFila).toBe(2);
    p = registraSfida(p, '2026-12-20', 3);
    expect(p.sfida.giorniDiFila).toBe(1);
    expect(miglioreDiOggi(p, '2026-12-21')).toBeNull();
  });

  it('stesso giorno, stesso seme', () => {
    expect(giornoDi(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(semeDelGiorno('2026-12-17')).toBe(semeDelGiorno('2026-12-17'));
    expect(semeDelGiorno('2026-12-17')).not.toBe(semeDelGiorno('2026-12-18'));
  });
});
