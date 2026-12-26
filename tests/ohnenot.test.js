// Was Spieler nicht tun sollen (sim/need.js, docs/TAKTIK-KERN-21-OHNE-NOT.md): weit weg vom Ball nicht rennen, nicht hin und her.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { attackDir } from '../src/sim/players.js';
import { PITCHES } from '../src/sim/pitch.js';
import { NEED, calm, needOn } from '../src/sim/need.js';

const was = NEED.on;
beforeEach(() => (NEED.on = true));
afterEach(() => (NEED.on = was));

// Mittelfeldspieler dist m vom Ball, Platz d m weiter in Laufrichtung x; vel = heutige Bewegung in x.
function scene(dist, d, { role = 'mid', vel = 0, behind = true, task = {} } = {}) {
  const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false, aiCoach: false }), p = m.players.find((q) => q.team === 0 && q.role === role), s = attackDir(m, 0);
  Object.assign(m.ball.pos, { x: 0, z: 0 });
  p.pos = { x: (behind ? -1 : 1) * s * dist, z: 0 };
  p.vel = { x: vel, z: 0 };
  return calm(m, p, { type: 'zone', ...task }, d, { x: 1, z: 0 }, { move: { x: 1, z: 0 }, sprint: true });
}

describe('Nicht rennen, wo Laufen reicht', () => {
  it('weit weg vom Ball: geht ruhig auf einen nahen Platz, läuft schneller auf einen fernen', () => {
    const near = scene(35, 6), far = scene(35, 18);
    expect(near.sprint).toBe(false);
    expect(near.move.x).toBeLessThan(0.45);
    expect(far.move.x).toBeGreaterThan(near.move.x * 1.8);
  });

  it('nah am Ball, als geschlagener Verteidiger und beim Lauf in den Strafraum bleibt das Tempo', () => {
    for (const o of [scene(6, 6), scene(35, 6, { role: 'def', behind: false }), scene(35, 6, { task: { box: true } }), scene(35, 6, { task: { type: 'support', burst: true } })]) {
      expect(o.sprint).toBe(true);
      expect(o.move.x).toBe(1);
    }
  });

  it('muss er umkehren, läuft er erst aus', () => {
    expect(scene(20, 30, { vel: -5 }).move.x).toBeLessThan(scene(20, 30, { vel: 5 }).move.x);
  });
});

describe('Ganze Spiele', () => {
  // Anteil der Zeit über 5,56 m/s (20 km/h) bei Feldspielern mehr als 25 m vom Ball, eine Halbzeit.
  const far = (on) => {
    NEED.on = on;
    const m = createMatch({ seed: 21, pitch: PITCHES.grossfeld, human: false, aiCoach: false });
    let n = 0, fast = 0;
    for (let k = 0; k < 7200; k++) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      if (k % 12 || m.phase !== 'play') continue;
      for (const p of m.players) if (p.role !== 'gk' && Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) > 25) n++, (fast += Math.hypot(p.vel.x, p.vel.z) > 5.56);
    }
    return fast / n;
  };
  it('weit weg vom Ball wird höchstens halb so oft gerannt', () => expect(far(true)).toBeLessThan(far(false) * 0.5));
  it('gilt nur auf dem Großfeld', () => {
    expect(needOn({ pitch: PITCHES.grossfeld })).toBe(true);
    expect(needOn({ pitch: PITCHES.park })).toBe(false);
  });
});
