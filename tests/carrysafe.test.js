// FIS 2.0: Ball sichern beim Führen (ai/decide.js CARRY_SAFE, docs/FIS-2.0-07-BALLSICHERN.md).
import { describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { CARRY_SAFE, outfieldIntent } from '../src/sim/ai/decide.js';

// Ballführer von Team 0 im Mittelkreis, ein Gegner 1,5 m direkt vor ihm (Richtung gegnerisches Tor), alle anderen weit weg.
function scene() {
  const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  const p = m.players.find((q) => q.team === 0 && q.role === 'mid');
  const o = m.players.find((q) => q.team === 1 && q.role === 'def');
  const s = attackDir(m, 0);
  for (const q of m.players) if (q !== p && q !== o) q.pos = { x: q.pos.x, y: 0, z: q.team === 0 ? 30 : -30 };
  p.pos = { x: 0, y: 0, z: 0 };
  p.facing = { x: s, z: 0 };
  o.pos = { x: 1.5 * s, y: 0, z: 0.1 };
  m.ball.pos = { x: 0.4 * s, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  m.ball.holder = null;
  m.ball.lastTouch = p.id;
  m.ball.lastAction = 'dribble';
  m.controlledId = null;
  m.chasers[0] = p.id; // er ist am Ball
  p.aimZ = 0;
  p.decideTimer = 5; // keine Entscheidung in diesem Schritt, nur die Laufrichtung
  p.pending = null;
  return { m, p, s };
}

describe('Ball sichern beim Führen', () => {
  it('Standard (Nutzerentscheid 2026-12-04): Ablegen an (lay 2), Abdrehen und Abschirmen aus', () => {
    expect(CARRY_SAFE).toEqual({ on: true, lay: 2, turn: false, shield: false });
  });
  it('ohne Abdrehen führt er den Ball nie nach hinten, mit turn dreht er vom Gegner weg', () => {
    const keep = { ...CARRY_SAFE };
    const a = scene();
    outfieldIntent(a.m, a.p, 1 / 60);
    expect(a.p.dribbleDir.x * a.s).toBeGreaterThan(0.1);
    Object.assign(CARRY_SAFE, { on: true, turn: true });
    try {
      const b = scene();
      outfieldIntent(b.m, b.p, 1 / 60);
      expect(b.p.dribbleDir.x * b.s).toBeLessThan(0);
    } finally {
      Object.assign(CARRY_SAFE, keep);
    }
  });
  it('mit shield schirmt der Zugestellte den Ball ab', () => {
    const keep = { ...CARRY_SAFE };
    Object.assign(CARRY_SAFE, { on: true, shield: true });
    try {
      const b = scene();
      b.p.shielding = false;
      outfieldIntent(b.m, b.p, 1 / 60);
      expect(b.p.shielding).toBe(true);
    } finally {
      Object.assign(CARRY_SAFE, keep);
    }
  });
});
