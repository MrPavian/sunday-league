// FIS 2.0 Schritt 10: Abseitsfalle (ai/team.js LINE_TRAP, docs/FIS-2.0-15-ABSEITSFALLE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { LINE_TRAP, updateTactics } from '../src/sim/ai/team.js';

const keep = { ...LINE_TRAP };
afterEach(() => Object.assign(LINE_TRAP, keep));

// Team 0 verteidigt: Kette steht auf einer Linie bei x = −15 (eigene Sicht), Team 1 führt den Ball bei +5 und spielt gleich ab,
// ein Stürmer von Team 1 steht 1 m vor der Kette.
function scene() {
  const m = createMatch({ seed: 4, pitch: PITCHES.grossfeld, human: false, aiCoach: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const defs = m.players.filter((p) => p.team === 0 && p.role === 'def');
  defs.forEach((p, i) => { p.pos = { x: -15 * s, y: 0, z: -9 + 6 * i }; p.vel = { x: 0, y: 0, z: 0 }; });
  const att = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  const carrier = att[0], striker = att[1];
  for (const o of att.slice(2)) o.pos = { x: 5 * s, y: 0, z: 20 };
  m.ball.pos = { x: 5 * s, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  carrier.pos = { x: 5.6 * s, y: 0, z: 0 };
  carrier.decideTimer = 0.1;
  striker.pos = { x: -14 * s, y: 0, z: 1 };
  m.ball.lastTouch = carrier.id;
  m.lastTouchTeam = 1;
  m.chasers = [null, carrier.id]; // Jäger aus dem letzten Schritt
  return { m, s, defs };
}
const lineX = (m, s, defs) => defs.map((p) => m.tactics[p.id]?.x * s).filter((x) => Number.isFinite(x));

describe('Abseitsfalle (LINE_TRAP)', () => {
  it('Standard (Nutzerentscheid 2026-12-05): an', () => {
    expect(keep.on).toBe(true);
  });
  it('ohne Schalter keine Falle', () => {
    LINE_TRAP.on = false;
    const { m } = scene();
    updateTactics(m, 1 / 60);
    expect(m.lineTrap).toBeUndefined();
  });
  it('mit Schalter rückt die Kette heraus (im Sprint), wer zu spät reagiert, bleibt auf der alten Linie', () => {
    LINE_TRAP.on = true;
    LINE_TRAP.chance = 1;
    LINE_TRAP.lag = 0;
    const a = scene();
    updateTactics(a.m, 1 / 60);
    expect(a.m.lineTrap[0].at).toBe(a.m.time);
    expect(a.m.lineStep[0]).toBeGreaterThan(a.m.time);
    const up = lineX(a.m, a.s, a.defs);
    expect(up.length).toBeGreaterThan(1);
    expect(a.defs.some((p) => a.m.tactics[p.id]?.trap)).toBe(true);
    LINE_TRAP.lag = 100; // niemand reagiert rechtzeitig
    const b = scene();
    updateTactics(b.m, 1 / 60);
    const late = lineX(b.m, b.s, b.defs);
    expect(Math.max(...late)).toBeLessThan(Math.max(...up));
    expect(b.defs.some((p) => b.m.tactics[p.id]?.trap)).toBe(false);
  });
  it('Antizipation (antic, Standard aus): Falle schon bei Ballkontrolle, nicht erst kurz vor dem Pass', () => {
    expect(keep.antic).toBe(false);
    LINE_TRAP.on = true;
    LINE_TRAP.chance = 1;
    for (const antic of [false, true]) {
      LINE_TRAP.antic = antic;
      const { m, defs } = scene();
      const c = m.players.find((p) => p.id === m.chasers[1]);
      c.decideTimer = 0.8; // Bedenkzeit noch lang: ohne antic keine Falle
      updateTactics(m, 1 / 60);
      expect(m.lineTrap?.[0]?.at === m.time).toBe(antic);
      void defs;
    }
    // Gleiche Lage, beide Male ausgelöst: Mit antic reagiert jeder Verteidiger schneller (Faktor 1 − antQ · Qualität < 1).
    const lags = [false, true].map((antic) => {
      LINE_TRAP.antic = antic;
      const { m } = scene();
      updateTactics(m, 1 / 60);
      return m.lineTrap[0].lag;
    });
    for (const id of Object.keys(lags[0])) expect(lags[1][id]).toBeLessThan(lags[0][id]);
  });
});
