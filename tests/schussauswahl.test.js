import { describe, expect, it } from 'vitest';
import { SHOT_PICK, shootRel } from '../src/sim/shotaim.js';

// Schussauswahl nach Schusswert (shotaim.js SHOT_PICK, Folgeauftrag 6 Teil 2), eingeschaltet (Nutzerentscheid 2026-12-15).
// Bezug ist das Mittel der gleichen Rolle im Spiel.
const pl = (role, shooting) => ({ role, attrs: { shooting } });

describe('Schussauswahl', () => {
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
});
