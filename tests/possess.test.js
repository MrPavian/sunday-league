// Ballbesitzspiel (possess.js POSSESS, docs/FIS-2.0-28-BALLBESITZ.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { tryExecute } from '../src/sim/actions.js';
import { POSSESS, safeOption, spaceAhead } from '../src/sim/possess.js';

const keep = { ...POSSESS };
afterEach(() => Object.assign(POSSESS, keep));

// Team 0 am Ball in der Mitte; alle anderen weit weg, außer den gesetzten.
function scene() {
  const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
  const opp = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  const p = own[0], mate = own[1];
  for (const q of [...own.slice(2), ...opp]) q.pos = { x: -20 * s, y: 0, z: q.team ? 18 : -18 };
  p.pos = { x: 0, y: 0, z: 0 };
  mate.pos = { x: 6 * s, y: 0, z: 6 };
  m.ball.pos = { x: 0.3 * s, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  m.ball.lastTouch = p.id;
  m.ball.lastAction = 'dribble';
  m.lastTouchTeam = 0;
  return { m, s, p, mate, opp };
}

describe('Ballbesitzspiel (POSSESS)', () => {
  it('Standard: exec an, keep aus (Nutzerentscheid 2026-12-07)', () => {
    expect(keep.on).toBe(true);
    expect(keep.exec).toBe(true);
    expect(keep.keep).toBe(false);
  });
  it('spaceAhead und safeOption', () => {
    const { m, s, p, mate, opp } = scene();
    expect(spaceAhead(m, p)).toBe(true);
    expect(safeOption(m, p)).toBe(mate);
    opp[0].pos = { x: 3 * s, y: 0, z: 0 };
    expect(spaceAhead(m, p)).toBe(false);
    opp[1].pos = { x: mate.pos.x, y: 0, z: mate.pos.z + 1 };
    expect(safeOption(m, p)).toBe(null);
  });
  it('exec: geplanter Pass aus dem eigenen Dribbling trotz Sperre nach der Berührung', () => {
    const run = (on) => {
      Object.assign(POSSESS, { on, exec: true });
      const { m, p, mate } = scene();
      p.kickCooldown = 0.2;
      p.pending = { type: 'pass', targetId: mate.id, ttl: 0.3, cone: -1 };
      tryExecute(m, p);
      return { pending: p.pending, passed: m.events.some((e) => e.type === 'pass' || e.type === 'whiff') };
    };
    const off = run(false), on = run(true);
    expect(off.pending).not.toBe(null);
    expect(off.passed).toBe(false);
    expect(on.pending).toBe(null);
    expect(on.passed).toBe(true);
  });
});
