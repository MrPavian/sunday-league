// Kopfball aufs Tor (headshot.js HEAD_SHOT, docs/FIS-2.0-32-KOPFBALL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { headerTouch, keeperSaves } from '../src/sim/actions.js';
import { HEAD_SHOT, headShot } from '../src/sim/headshot.js';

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
  it('Schalter ist an (Nutzerentscheid), nur auf dem Großfeld', () => {
    expect(keep.on).toBe(true);
    expect(headShot({ pitch: PITCHES.grossfeld })).toBe(HEAD_SHOT);
    expect(headShot({ pitch: PITCHES.rasenplatz })).toBe(null);
  });
  it('place: Kopfbälle gehen weiter in die Ecken', () => {
    const seeds = [...Array(60)].map((_, i) => i + 1);
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    HEAD_SHOT.on = false;
    const off = spread(seeds);
    Object.assign(HEAD_SHOT, { on: true, place: 0.95 });
    const on = spread(seeds);
    expect(off.length).toBeGreaterThan(20);
    expect(on.length).toBeGreaterThan(20);
    expect(avg(on)).toBeGreaterThan(avg(off) + 0.3);
  });
  it('beat: Kopfbälle auf den Kasten schlagen den Torwart öfter', () => {
    const beaten = () => {
      let n = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false });
        m.phase = 'play';
        const gk = m.players.find((q) => q.team === 1 && q.role === 'gk'), s = attackDir(m, 0), f = m.players.find((q) => q.team === 0 && q.role === 'fwd');
        for (const q of m.players) if (q !== gk) q.pos = { x: -s * 30, y: 0, z: q.id % 2 ? 20 : -20 };
        gk.pos = { x: s * (m.pitch.halfLength - 1), y: 0, z: 0 };
        m.ball.pos = { x: s * (m.pitch.halfLength - 1.8), y: 1, z: 1 };
        m.ball.vel = { x: s * 14, y: 0, z: 1 };
        Object.assign(m.ball, { holder: null, lastAction: 'header', lastTouch: f.id });
        Object.assign(m, { lastTouchTeam: 0, time: 20, shotTime: 19.6, shotFrom: { x: s * (m.pitch.halfLength - 7), z: 1 } });
        m.events.length = 0;
        keeperSaves(m);
        n += m.events.some((e) => e.type === 'beaten');
      }
      return n;
    };
    HEAD_SHOT.on = false;
    const off = beaten();
    HEAD_SHOT.on = true;
    expect(beaten()).toBeGreaterThan(off * 1.3 + 5);
  });
});
