// Kopfball aufs Tor (headshot.js HEAD_SHOT, docs/FIS-2.0-32-KOPFBALL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { headerTouch } from '../src/sim/actions.js';
import { HEAD_SHOT } from '../src/sim/headshot.js';

const keep = { ...HEAD_SHOT };
afterEach(() => Object.assign(HEAD_SHOT, keep));

// Angreifer 8 m vor dem Tor, Ball in Kopfhöhe, kein Gegner in der Nähe: Wohin geht der Kopfball (z an der Torlinie)?
const spread = (seeds) => {
  const out = [];
  for (const seed of seeds) {
    const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false });
    m.phase = 'play';
    const p = m.players.find((q) => q.team === 0 && q.role === 'fwd');
    const s = attackDir(m, 0);
    for (const q of m.players) if (q !== p) q.pos = { x: -s * 30, y: 0, z: q.id % 2 ? 20 : -20 };
    p.pos = { x: s * (m.pitch.halfLength - 8), y: 0, z: 0 };
    p.kickCooldown = 0;
    p.attrs.heading = 1;
    m.ball.pos = { x: p.pos.x, y: 1.8, z: 0.2 };
    m.ball.vel = { x: s * 10, y: 0, z: 0 };
    m.ball.holder = null;
    headerTouch(m);
    if (m.ball.lastAction !== 'header' || m.ball.lastTouch !== p.id) continue;
    const t = 8 / Math.abs(m.ball.vel.x);
    out.push(Math.abs(m.ball.pos.z + m.ball.vel.z * t));
  }
  return out;
};

describe('Kopfball aufs Tor (HEAD_SHOT)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('place: Kopfbälle gehen weiter in die Ecken', () => {
    const seeds = [...Array(60)].map((_, i) => i + 1);
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const off = spread(seeds);
    Object.assign(HEAD_SHOT, { on: true, place: 0.95 });
    const on = spread(seeds);
    expect(off.length).toBeGreaterThan(20);
    expect(on.length).toBeGreaterThan(20);
    expect(avg(on)).toBeGreaterThan(avg(off) + 0.3);
  });
});
