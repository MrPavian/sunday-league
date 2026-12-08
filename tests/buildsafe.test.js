// Spielaufbau absichern (buildsafe.js BUILD_SAFE, docs/FIS-2.0-38-AUFBAU.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { keeperIntent } from '../src/sim/ai/keeper.js';
import { BUILD_SAFE } from '../src/sim/buildsafe.js';

const keep = { ...BUILD_SAFE };
afterEach(() => Object.assign(BUILD_SAFE, keep));

// Torwart hält den Ball; ein Mitspieler 12 m vor ihm, ein Gegner 6 m neben dem Mitspieler, alle anderen weit weg.
const decide = () => {
  const m = createMatch({ seed: 2, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  const s = attackDir(m, 0);
  const gk = m.players.find((p) => p.team === 0 && p.role === 'gk');
  const mate = m.players.find((p) => p.team === 0 && p.role === 'def');
  const opp = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  for (const q of m.players) q.pos = { x: s * 30, y: 0, z: q.team ? 25 : -25 };
  gk.pos = { x: -s * (m.pitch.halfLength - 2), y: 0, z: 0 };
  mate.pos = { x: gk.pos.x + s * 12, y: 0, z: 0 };
  opp.pos = { x: mate.pos.x, y: 0, z: 6 };
  m.ball.holder = gk.id;
  m.ball.lastTouch = gk.id;
  gk.holdTimer = 3.5;
  gk.pending = null;
  keeperIntent(m, gk, 1 / 60);
  return { pending: gk.pending, mate };
};

describe('Spielaufbau absichern (BUILD_SAFE)', () => {
  it('Standard: gk an, pass aus (Nutzerentscheid 2026-12-08)', () => {
    expect(keep.on).toBe(true);
    expect(keep.gk).toBe(true);
    expect(keep.pass).toBe(false);
  });
  it('gk: kurz nur, wenn um den Mitspieler gkNear m frei sind – sonst weit', () => {
    Object.assign(BUILD_SAFE, { on: false });
    const off = decide();
    expect(off.pending.targetId).toBe(off.mate.id);
    Object.assign(BUILD_SAFE, { on: true, gk: true, pass: false });
    const on = decide();
    expect(on.pending.targetId).toBeUndefined();
    expect(on.pending.lofted).toBe(true);
  });
});
