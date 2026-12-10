import { describe, expect, it } from 'vitest';
import { HOTHEAD, profilesOf } from '../src/sim/profiles.js';
import { roughness } from '../src/sim/fouls.js';

// Hitzkopf (profiles.js HOTHEAD): junge Feldspieler, die lieber reingehen als den Ball spielen – aus Zweikampf minus Technik abgeleitet.
const mk = (tackling, technique, age = 20, position = 'def') => ({ name: 'Testspieler', position, age, attrs: { pace: 0.4, stamina: 0.4, technique, tackling, heading: 0.5, shooting: 0.4, passing: 0.5 }, traits: [] });

describe('Hitzkopf', () => {
  it('ist eingeschaltet', () => {
    expect(HOTHEAD.on).toBe(true);
    expect(HOTHEAD.rough).toBeGreaterThan(1);
  });
  it('jung und grätschfreudig ja, älter oder technisch sauber nein', () => {
    expect(profilesOf(mk(0.7, 0.45))).toContain('hitzkopf');
    expect(profilesOf(mk(0.7, 0.45, 28))).not.toContain('hitzkopf');
    expect(profilesOf(mk(0.5, 0.5))).not.toContain('hitzkopf');
    expect(profilesOf(mk(0.7, 0.45, 20, 'gk'))).not.toContain('hitzkopf');
  });
  it('geht rauer zur Sache; Schalter aus vergibt das Profil nicht', () => {
    const m = { score: [0, 0] };
    const hot = { ...mk(0.7, 0.45), team: 0, stamina: 1 };
    const calm = { ...mk(0.7, 0.45, 28), team: 0, stamina: 1 };
    expect(roughness(m, hot)).toBeCloseTo(roughness(m, calm) * HOTHEAD.rough, 6);
    HOTHEAD.on = false;
    try { expect(profilesOf(mk(0.7, 0.45))).not.toContain('hitzkopf'); } finally { HOTHEAD.on = true; }
  });
});
