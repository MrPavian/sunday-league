import { describe, expect, it } from 'vitest';
import { ACCEL } from '../src/sim/actions.js';
import { OFFBALL, overlapRun } from '../src/sim/offball.js';

// Laufwege ohne Ball (offball.js OFFBALL, Folgeauftrag 4) und Antritt je Spieler (actions.js ACCEL), Nutzerentscheid 2026-12-13:
// Hinterlaufen, Antritt und Mittelfeld vor den Ball an; Raumbesetzung, Passweg, Lauf auf die Kette, Ablösen im richtigen Moment bleiben aus.
const pl = (id, team, role, x, z) => ({ id, team, role, state: 'normal', pos: { x, z }, home: { x, z }, attrs: {} });

describe('Laufwege ohne Ball', () => {
  it('nur Hinterlaufen, Mittelfeld vor den Ball und Antritt sind eingeschaltet', () => {
    expect(OFFBALL.on).toBe(true);
    expect(OFFBALL.overlap).toBe(true);
    expect(OFFBALL.front).toBe(true);
    expect(OFFBALL.fMid).toBeGreaterThan(2); // vorher 2 m vor dem Ball
    for (const k of ['lanes', 'depth', 'timing', 'read', 'shadow']) expect(OFFBALL[k]).toBe(false);
    expect(ACCEL.on).toBe(true);
  });
  it('der äußere Verteidiger hinterläuft den ballführenden Flügelspieler außen', () => {
    const wing = pl(1, 0, 'mid', 10, 12), fb = pl(2, 0, 'def', -5, 14), cb = pl(3, 0, 'def', -8, 3);
    const m = { time: 0, players: [wing, fb, cb], ball: { pos: { x: 10.5, z: 12 }, lastTouch: 1 }, lastTouchTeam: 0, pass: null,
      pitch: { halfLength: 30, halfWidth: 20 } };
    const spot = overlapRun(m, fb);
    expect(spot?.ovl).toBe(true);
    expect(spot.x).toBeGreaterThan(wing.pos.x); // vor dem Flügelspieler
    expect(Math.abs(spot.z)).toBeGreaterThan(Math.abs(wing.pos.z)); // außen an ihm vorbei
    expect(overlapRun(m, cb)).toBeNull(); // der innere Verteidiger bleibt
  });
});
