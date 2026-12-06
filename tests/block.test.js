// Mittelfeldblock und Abspiel vor dem Kontakt (block.js BLOCK, docs/FIS-2.0-24-BLOCK.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { BLOCK, blockEngage, blockedAhead } from '../src/sim/block.js';

const keep = { ...BLOCK };
afterEach(() => Object.assign(BLOCK, keep));

// Team 1 führt den Ball; Team 0 verteidigt. bx: Ballposition aus Sicht von Team 0 (Anteil der halben Länge, − = eigene Hälfte).
function scene(bx, z = 0, facingFwd = true) {
  const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s0 = attackDir(m, 0), s1 = attackDir(m, 1);
  const c = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  m.ball.pos = { x: bx * m.pitch.halfLength * s0, y: 0.11, z };
  c.pos = { x: m.ball.pos.x, y: 0, z };
  c.facing = { x: facingFwd ? s1 : -s1, z: 0 };
  m.ball.lastTouch = c.id;
  m.lastTouchTeam = 1;
  return { m, c, s0, s1 };
}

describe('Mittelfeldblock (BLOCK)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
    expect(keep.release).toBe(false);
    expect(keep.flight).toBe(false);
  });
  it('Pressingzone: im eigenen letzten Drittel anlaufen, im Mittelfeld nur stellen', () => {
    expect(blockEngage(scene(-0.6).m, 0, scene(-0.6).c)).toBe(true);
    const mid = scene(0.1);
    expect(blockEngage(mid.m, 0, mid.c)).toBe(false);
  });
  it('Auslöser: Seitenlinie und Rücken zur Spielrichtung', () => {
    const side = scene(0.1, PITCHES.rasenplatz.halfWidth * 0.9);
    expect(blockEngage(side.m, 0, side.c)).toBe(true);
    const turned = scene(0.1, 0, false);
    expect(blockEngage(turned.m, 0, turned.c)).toBe(true);
  });
  it('release: Gegner vor dem Ballführenden im Weg, dahinter nicht', () => {
    const { m, c, s1 } = scene(0.1);
    const o = m.players.find((p) => p.team === 0 && p.role !== 'gk');
    for (const q of m.players) if (q.team === 0 && q !== o && q.role !== 'gk') q.pos = { x: c.pos.x, y: 0, z: 25 };
    o.pos = { x: c.pos.x + 3 * s1, y: 0, z: c.pos.z };
    expect(blockedAhead(m, c)).toBe(true);
    o.pos = { x: c.pos.x - 3 * s1, y: 0, z: c.pos.z };
    expect(blockedAhead(m, c)).toBe(false);
  });
});
