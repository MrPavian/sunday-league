import { describe, expect, it } from 'vitest';
import { FIGHTER, LUNG, NERVY, SPRINT, TEAMPLAY, pressureChaos } from '../src/sim/profiles.js';

// Nachgeschärfte Spielertypen (profiles.js): Nervös, Kämpfer und Mannschaftsspieler eingeschaltet; Sprinter gebaut, bleibt aus
// (gemessen ohne Wirkung, ROADMAP).
const pl = (id, team, x, profs) => ({ id, team, state: 'normal', role: 'mid', pos: { x, z: 0 }, attrs: {}, traits: [], _profiles: profs });
const scene = (profs) => {
  const p = pl(1, 0, 0, profs);
  const m = { players: [p, pl(2, 1, 1, [])], score: [0, 0], time: 0, duration: 600, phase: 'play' };
  return { m, p };
};

describe('Spielertypen nachgeschärft', () => {
  it('Nervös, Kämpfer und Mannschaftsspieler sind eingeschaltet, Sprinter aus', () => {
    expect(NERVY.on).toBe(true);
    expect(FIGHTER.on).toBe(true);
    expect(TEAMPLAY.on).toBe(true);
    expect(SPRINT.on).toBe(false);
    expect(FIGHTER.steal).toBeGreaterThan(0);
    expect(FIGHTER.block).toBeGreaterThan(0);
    expect(TEAMPLAY.risk).toBeGreaterThan(1.2);
  });
  it('Laufwunder: nur die Ausdauer ist eingeschaltet (Nutzerentscheid 2026-12-11)', () => {
    expect(LUNG.on).toBe(true);
    expect(LUNG.drain).toBeGreaterThan(0);
    expect(LUNG.drain).toBeLessThan(1);
    expect(LUNG.press).toBe(0);
    expect(LUNG.caught).toBe(1);
    expect(LUNG.fwd).toBe(false);
  });
  it('der Nervöse streut unter Druck stärker als ohne Schalter', () => {
    const { m, p } = scene(['nervoes']);
    const on = pressureChaos(m, p);
    NERVY.on = false;
    let off;
    try { off = pressureChaos(m, p); } finally { NERVY.on = true; }
    const plain = scene([]);
    expect(off).toBeGreaterThan(pressureChaos(plain.m, plain.p));
    expect(on - 1).toBeCloseTo((off - 1) * NERVY.k / 0.6, 6);
  });
});
