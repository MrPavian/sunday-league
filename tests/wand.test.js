import { describe, expect, it } from 'vitest';
import { WALL, profilesOf } from '../src/sim/profiles.js';

// Wandspieler (profiles.js WALL): Stürmer mit Körper – nur aus der Kraft (attrs.strength) abgeleitet.
const mk = (strength, position = 'fwd') => ({ name: 'Testspieler', position, age: 26, attrs: { pace: 0.4, stamina: 0.4, technique: 0.5, tackling: 0.4, heading: 0.5, shooting: 0.5, passing: 0.5, strength }, traits: [] });

describe('Wandspieler', () => {
  it('ist eingeschaltet, Anspielbonus und langer Ball aktiv', () => {
    expect(WALL.on).toBe(true);
    expect(WALL.seek).toBeGreaterThan(0);
    expect(WALL.long).toBeGreaterThan(0);
  });
  it('kräftiger Stürmer ja, schmächtiger nein', () => {
    expect(profilesOf(mk(0.8))).toContain('wand');
    expect(profilesOf(mk(0.4))).not.toContain('wand');
  });
  it('nur Stürmer; Schalter aus vergibt das Profil nicht', () => {
    expect(profilesOf(mk(0.8, 'mid'))).not.toContain('wand');
    WALL.on = false;
    try { expect(profilesOf(mk(0.8))).not.toContain('wand'); } finally { WALL.on = true; }
  });
});
