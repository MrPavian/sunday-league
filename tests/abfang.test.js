import { describe, expect, it } from 'vitest';
import { INTERCEPT, profilesOf } from '../src/sim/profiles.js';

// Abfangjäger (profiles.js INTERCEPT): Abwehr und Mittelfeld, die das Spiel lesen – aus Antizipation und Stellungsspiel abgeleitet.
const mk = (read, position = 'def') => ({ name: 'Testspieler', position, age: 26, attrs: { pace: 0.4, stamina: 0.4, technique: 0.5, tackling: 0.5, heading: 0.5, shooting: 0.4, passing: 0.5, anticipation: read, positioning: read }, traits: [] });

describe('Abfangjäger', () => {
  it('ist eingeschaltet und rückt in den Passweg', () => {
    expect(INTERCEPT.on).toBe(true);
    expect(INTERCEPT.lane).toBeGreaterThan(0);
  });
  it('wer das Spiel liest ja, wer es nicht liest nein', () => {
    expect(profilesOf(mk(0.8))).toContain('abfang');
    expect(profilesOf(mk(0.8, 'mid'))).toContain('abfang');
    expect(profilesOf(mk(0.4))).not.toContain('abfang');
  });
  it('nicht im Sturm; Schalter aus vergibt das Profil nicht', () => {
    expect(profilesOf(mk(0.8, 'fwd'))).not.toContain('abfang');
    INTERCEPT.on = false;
    try { expect(profilesOf(mk(0.8))).not.toContain('abfang'); } finally { INTERCEPT.on = true; }
  });
});
