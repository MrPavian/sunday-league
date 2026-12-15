import { describe, expect, it } from 'vitest';
import { SHOT_AIM, aimFactor, aimSlope } from '../src/sim/shotaim.js';

// Schussstreuung nach Schusswert (shotaim.js SHOT_AIM.factor, Folgeauftrag 6), eingeschaltet (Nutzerentscheid 2026-12-15).
const shooter = (shooting) => ({ attrs: { shooting } });
const m = {}; // ohne Spielerliste: vs() liefert den Rohwert

describe('Schussstreuung', () => {
  it('Faktor an, Zielwahl und Steigung aus', () => {
    expect(SHOT_AIM.on).toBe(true);
    expect(SHOT_AIM.factor).toBe(true);
    expect(SHOT_AIM.aim).toBe(false);
    expect(SHOT_AIM.slope).toBe(false);
    expect(aimSlope()).toBe(0.16);
  });
  it('schwacher Schütze streut mehr als starker, Mitte = 1', () => {
    const weak = aimFactor(m, shooter(0.2)), mid = aimFactor(m, shooter(SHOT_AIM.mid)), strong = aimFactor(m, shooter(0.9));
    expect(weak).toBeGreaterThan(mid);
    expect(mid).toBeCloseTo(1, 10);
    expect(strong).toBeLessThan(mid);
  });
  it('bleibt in den Grenzen fMin…fMax', () => {
    expect(aimFactor(m, shooter(0))).toBeLessThanOrEqual(SHOT_AIM.fMax);
    expect(aimFactor(m, shooter(5))).toBeGreaterThanOrEqual(SHOT_AIM.fMin);
  });
});
