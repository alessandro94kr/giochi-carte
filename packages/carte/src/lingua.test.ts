import { describe, expect, it } from 'vitest';
import { linguaDelBrowser } from './lingua';

describe('lingua', () => {
  it('italiano per i browser in italiano, inglese per gli altri', () => {
    expect(linguaDelBrowser(['it-IT', 'en'])).toBe('it');
    expect(linguaDelBrowser(['fr-FR', 'it'])).toBe('it');
    expect(linguaDelBrowser(['de-DE'])).toBe('en');
    expect(linguaDelBrowser([])).toBe('en');
  });
});
