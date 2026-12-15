import { describe, expect, it } from 'vitest';
import { SHOT_PICK, shootRel } from '../src/sim/shotaim.js';
import { PASS_PICK, passK, passRisk, roleRel } from '../src/sim/actpick.js';

// Schussauswahl nach Schusswert (shotaim.js SHOT_PICK) und Passwahl nach Passwert (actpick.js PASS_PICK), Folgeauftrag 6 Teil 2,
// beide eingeschaltet (Nutzerentscheid 2026-12-15).
// Bezug ist das Mittel der gleichen Rolle im Spiel.
const pl = (role, shooting) => ({ role, attrs: { shooting } });

describe('Schuss- und Passauswahl', () => {
  it('ist eingeschaltet', () => {
    expect(SHOT_PICK.on).toBe(true);
    expect(SHOT_PICK.range).toBeGreaterThan(0);
    expect(SHOT_PICK.hold).toBeGreaterThan(0);
  });
  it('misst den Schusswert am Mittel der eigenen Rolle', () => {
    const a = pl('fwd', 0.7), b = pl('fwd', 0.5), d = pl('def', 0.2);
    const m = { players: [a, b, d, pl('gk', 0.1)] };
    expect(shootRel(m, a)).toBeCloseTo(0.1, 10);
    expect(shootRel(m, b)).toBeCloseTo(-0.1, 10);
    expect(shootRel(m, d)).toBeCloseTo(0, 10); // einziger Verteidiger: genau das Mittel
  });
  it('Passwahl: besserer Passgeber der Rolle riskiert mehr und spielt öfter nach vorn', () => {
    expect(PASS_PICK.on).toBe(true);
    const a = { role: 'mid', attrs: { passing: 0.7 } }, b = { role: 'mid', attrs: { passing: 0.5 } };
    const m = { players: [a, b] };
    expect(roleRel(m, a, 'passing')).toBeCloseTo(0.1, 10);
    expect(passRisk(m, a)).toBeGreaterThan(0);
    expect(passRisk(m, b)).toBeLessThan(0);
    expect(passK(m, a, PASS_PICK.open)).toBeGreaterThan(1);
    expect(passK(m, b, PASS_PICK.open)).toBeLessThan(1);
  });
});
