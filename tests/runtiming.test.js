// FIS 2.0 Schritt 11: Timing und Fehler an der Abseitslinie (src/sim/runs.js RUN_TIMING, docs/FIS-2.0-16-TIMING.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { RUN_TIMING, depthRun, lineErr, offsideLineX, offsideSelf, rollLineErr, seeChance } from '../src/sim/runs.js';

const keep = { ...RUN_TIMING };
afterEach(() => Object.assign(RUN_TIMING, keep));

// Team 0 greift an: Abwehr von Team 1 bei x ≈ 20, Ballführer bei 5 (Jäger), Stürmer 1 m vor der Linie.
function scene() {
  const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = m.sidesSwapped ? -1 : 1;
  const t0 = m.players.filter((p) => p.team === 0);
  const t1 = m.players.filter((p) => p.team === 1);
  t1.forEach((p, i) => (p.pos = { x: s * (p.role === 'gk' ? 50 : 20 - i * 0.1), y: 0, z: i - 5 }));
  t0.forEach((p, i) => (p.pos = { x: s * (-20 + i), y: 0, z: 25 - i }));
  const kicker = t0.find((p) => p.role === 'mid');
  const fwd = t0.find((p) => p.role === 'fwd');
  kicker.pos = { x: s * 5, y: 0, z: 0 };
  kicker.decideTimer = 0.3;
  m.ball.pos = { x: s * 5.4, y: 0.11, z: 0 };
  m.ball.lastTouch = kicker.id;
  m.lastTouchTeam = 0;
  m.chasers = [kicker.id, null];
  fwd.pos = { x: s * 18.9, y: 0, z: 2 };
  return { m, s, kicker, fwd };
}

describe('Timing und Fehler an der Abseitslinie (RUN_TIMING)', () => {
  it('Standard (Nutzerentscheid 2026-12-05): an, alle drei Teile', () => {
    expect(keep).toMatchObject({ on: true, misjudge: true, see: true, depth: true });
  });
  it('ohne Schalter kein Fehler, kein Lauf, feste Erkennungschance', () => {
    RUN_TIMING.on = false;
    const { m, kicker, fwd } = scene();
    rollLineErr(m, fwd);
    expect(lineErr(fwd)).toBe(0);
    expect(depthRun(m, fwd)).toBeNull();
    expect(seeChance(m, kicker, 0.85)).toBe(0.85);
  });
  it('misjudge: eigene Einschätzung weicht um den Linienfehler ab', () => {
    RUN_TIMING.on = true;
    const { m, s, fwd } = scene();
    const line = offsideLineX(m, 0);
    fwd.lineErr = 2;
    fwd.pos.x = s * (line + 1); // 1 m drüber, glaubt aber, die Linie sei 2 m weiter
    expect(offsideSelf(m, fwd)).toBe(false);
    fwd.lineErr = -2;
    fwd.pos.x = s * (line - 1);
    expect(offsideSelf(m, fwd)).toBe(true);
    rollLineErr(m, fwd);
    expect(Number.isFinite(lineErr(fwd))).toBe(true);
  });
  it('see: schwächerer Passgeber erkennt Abseits seltener', () => {
    RUN_TIMING.on = true;
    const { m, kicker } = scene();
    kicker.attrs.passing = 0.9;
    const good = seeChance(m, kicker, 0.85);
    kicker.attrs.passing = 0.3;
    const weak = seeChance(m, kicker, 0.85);
    expect(good).toBeLessThanOrEqual(0.85);
    expect(weak).toBeLessThan(good);
  });
  it('depth: Stürmer an der Linie startet seinen Lauf in die Tiefe hinter die Kette', () => {
    RUN_TIMING.on = true;
    RUN_TIMING.chance = 1;
    RUN_TIMING.jitter = 0;
    const { m, s, fwd } = scene();
    expect(depthRun(m, fwd)).toBeNull(); // geplant, Start erst lead s vor dem Abspiel
    expect(fwd.depth.at).toBeCloseTo(m.time + 0.3 - RUN_TIMING.lead, 5);
    m.time = fwd.depth.at;
    const go = depthRun(m, fwd);
    expect(go.box).toBe(true);
    expect(go.x * s).toBeGreaterThan(offsideLineX(m, 0) + 4);
  });
});
