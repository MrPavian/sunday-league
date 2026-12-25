// Ruhigerer Aufbau (docs/TAKTIK-KERN-13-AUFBAU.md): flache Pässe über 16 m bleiben auf dem Großfeld am Boden (sim/actions.js PASS_FLAT),
// Ballsicherung nur im geordneten Aufbau (sim/tacticcore.js TACTIC_CORE.secure).
import { afterEach, describe, expect, it } from 'vitest';
import { PASS_FLAT } from '../src/sim/actions.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { TACTIC_CORE } from '../src/sim/tacticcore.js';

const keep = { ...PASS_FLAT };
afterEach(() => Object.assign(PASS_FLAT, keep));

// Pass über d Meter zu einem freien Mitspieler, alle anderen weit weg: höchster Punkt und Tempo des Balls auf Höhe des Mitspielers.
function flat(pitchId, d) {
  const pitch = PITCHES[pitchId], m = createMatch({ seed: 5, pitch, human: false, aiCoach: false });
  m.phase = 'play';
  m.setPiece = null;
  const s = attackDir(m, 0), [p, t] = m.players.filter((q) => q.team === 0 && q.role !== 'gk');
  for (const q of m.players) if (q !== p && q !== t) q.pos = { x: q.team ? s * (pitch.halfLength - 2) : -s * (pitch.halfLength - 2), y: 0, z: q.id % 2 ? pitch.halfWidth - 1 : 1 - pitch.halfWidth };
  p.pos = { x: 0, y: 0, z: -d / 2 };
  t.pos = { x: 0, y: 0, z: d / 2 };
  p.facing = { x: 0, z: 1 };
  m.ball.pos = { x: 0, y: 0.11, z: -d / 2 + 0.4 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  p.pending = { type: 'pass', targetId: t.id, cone: -1, ttl: 0.5 };
  let hi = 0, v = null, kicked = false;
  for (let i = 0; i < 180 && v === null; i++) {
    t.pos = { x: 0, y: 0, z: d / 2 + 5 }; // steht erst dahinter, damit er den Ball nicht vorher annimmt
    if (!kicked) t.pos.z = d / 2;
    stepMatch(m, undefined, 1 / 60);
    if (m.events.some((e) => e.type === 'pass')) kicked = true;
    m.events.length = 0;
    if (!kicked) continue;
    hi = Math.max(hi, m.ball.pos.y);
    if (m.ball.pos.z >= d / 2 - 0.5) v = Math.hypot(m.ball.vel.x, m.ball.vel.z);
  }
  return { hi, v };
}

describe('Ruhigerer Aufbau', () => {
  it('beide Teile an, Ballsicherung nicht direkt nach dem Ballgewinn', () => {
    expect(PASS_FLAT.on).toBe(true);
    expect(TACTIC_CORE.secure.on).toBe(true);
    expect(TACTIC_CORE.secure.phases).toEqual(['aufbau', 'vorwaerts']);
  });

  it('flacher Pass über 16 m: am Boden und so fest wie der 16-m-Pass, sonst wie vorher', () => {
    PASS_FLAT.on = true;
    const on = flat('grossfeld', 22);
    expect(on.hi).toBeLessThan(0.3);
    expect(on.v).toBeGreaterThan(8);
    expect(on.v).toBeLessThan(11.5);
    const small = flat('sportplatz', 22);
    PASS_FLAT.on = false;
    const off = flat('grossfeld', 22);
    expect(off.hi).toBeGreaterThan(0.4);
    expect(flat('sportplatz', 22)).toEqual(small);
  });
});
