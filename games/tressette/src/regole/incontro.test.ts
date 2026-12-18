/* eslint-disable ts-patterns/no-magic-numbers -- punteggi di esempio nei test */
import { describe, expect, it } from 'vitest';
import { Incontro } from './incontro';

describe('incontro a 21', () => {
  it('continua finché nessuno arriva a 21', () => {
    const i = new Incontro();
    i.registraSmazzata([6, 5]);
    i.registraSmazzata([7, 4]);
    expect(i.totali).toEqual([13, 9]);
    expect(i.vincitore).toBeNull();
  });

  it('vince chi arriva a 21 con più punti', () => {
    const i = new Incontro();
    i.registraSmazzata([20, 18]);
    i.registraSmazzata([2, 9]);
    expect(i.vincitore).toBe(1);
  });

  it('in parità sopra 21 si gioca ancora', () => {
    const i = new Incontro();
    i.registraSmazzata([21, 21]);
    expect(i.vincitore).toBeNull();
  });

  it('alterna chi apre la smazzata', () => {
    const i = new Incontro();
    expect(i.primo).toBe(0);
    i.registraSmazzata([1, 1]);
    expect(i.primo).toBe(1);
  });
});
