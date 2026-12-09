import { describe, expect, it } from 'vitest';
import { VOLL, profilesOf } from '../src/sim/profiles.js';

// Vollstrecker (profiles.js VOLL): Stürmer, der lieber selbst abschließt – nur aus Schießen und Passen abgeleitet.
const mk = (attrs, position = 'fwd') => ({ name: 'Testspieler', position, age: 26, attrs: { pace: 0.4, stamina: 0.4, technique: 0.5, tackling: 0.4, heading: 0.5, ...attrs }, traits: [] });

describe('Vollstrecker', () => {
  it('ist eingeschaltet', () => expect(VOLL.on).toBe(true));
  it('Stürmer mit starkem Schuss und schwächerem Passen', () => {
    expect(profilesOf(mk({ shooting: 0.75, passing: 0.45 }))).toContain('vollstrecker');
    expect(profilesOf(mk({ shooting: 0.75, passing: 0.72 }))).not.toContain('vollstrecker'); // passt genauso gut
    expect(profilesOf(mk({ shooting: 0.5, passing: 0.3 }))).not.toContain('vollstrecker'); // Schuss zu schwach
  });
  it('nur Stürmer; Schalter aus vergibt das Profil nicht', () => {
    expect(profilesOf(mk({ shooting: 0.75, passing: 0.45 }, 'mid'))).not.toContain('vollstrecker');
    VOLL.on = false;
    try { expect(profilesOf(mk({ shooting: 0.75, passing: 0.45 }))).not.toContain('vollstrecker'); } finally { VOLL.on = true; }
  });
});
