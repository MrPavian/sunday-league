import { describe, expect, it } from 'vitest';
import { CYNIC, profilesOf } from '../src/sim/profiles.js';

// Abgezockter (profiles.js CYNIC): erfahrene Abwehr- und Mittelfeldspieler mit viel Spielverständnis; stoppen Konter mit dem
// taktischen Foul (fouls.js stepContactFouls).
const mk = (anticipation, age = 32, position = 'def') => ({ name: 'Testspieler', position, age, attrs: { pace: 0.4, stamina: 0.4, technique: 0.45, tackling: 0.5, heading: 0.5, shooting: 0.4, passing: 0.5, anticipation }, traits: [] });

describe('Abgezockter', () => {
  it('ist eingeschaltet und foult öfter, wenn er überlaufen wird', () => {
    expect(CYNIC.on).toBe(true);
    expect(CYNIC.cyn).toBeGreaterThan(1);
  });
  it('erfahren und spielklug ja; jung, ohne Spielverständnis, Stürmer oder Torwart nein', () => {
    expect(profilesOf(mk(0.75))).toContain('abgezockt');
    expect(profilesOf(mk(0.75, 24))).not.toContain('abgezockt');
    expect(profilesOf(mk(0.45))).not.toContain('abgezockt');
    expect(profilesOf(mk(0.75, 32, 'fwd'))).not.toContain('abgezockt');
    expect(profilesOf(mk(0.75, 32, 'gk'))).not.toContain('abgezockt');
  });
  it('Schalter aus vergibt das Profil nicht', () => {
    CYNIC.on = false;
    try { expect(profilesOf(mk(0.75))).not.toContain('abgezockt'); } finally { CYNIC.on = true; }
  });
});
