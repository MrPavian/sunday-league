// Gestreifte Schüsse (sim/actions.js GRAZE, docs/TAKTIK-KERN-30-ZUFALLSTORE.md): Der Verteidiger kommt nur mit der Fußspitze dran, der Schuss fliegt weiter.
import { afterEach, describe, expect, it } from 'vitest';
import { bodyBlock, GRAZE } from '../src/sim/actions.js';
import { createCommentator } from '../src/sim/commentary.js';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { restartFromOut } from '../src/sim/setpieces.js';

const AUS = { ...GRAZE };
afterEach(() => Object.assign(GRAZE, AUS));

// Mannschaft 0 schießt aus 16 m flach aufs Tor, ein Verteidiger steht 0,6 m neben der Bahn, alle anderen sind weit weg.
function schuss(seed, pitch = PITCHES.grossfeld) {
  const m = createMatch({ seed, pitch, human: false }), dir = attackDir(m, 0), hl = m.pitch.halfLength;
  m.phase = 'play';
  m.players.forEach((p, i) => (p.pos = { x: -dir * (hl - 1 - (i % 5)), z: -20 + i }));
  const s = m.players.find((p) => p.team === 0 && p.role !== 'gk'), d = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  s.pos = { x: dir * (hl - 16), z: 0 };
  d.pos = { x: dir * (hl - 12), z: 0.6 };
  Object.assign(m.ball, { holder: null, lastTouch: s.id, lastAction: 'shoot', pos: { x: dir * (hl - 12), y: 0.2, z: 0 }, vel: { x: dir * 22, y: 1, z: 0 } });
  m.lastTouchTeam = 0;
  m.shotTime = m.time;
  m.events.length = 0;
  return { m, s, d, dir, hl };
}

describe('gestreifte Schüsse', () => {
  it('mit Schalter: anderer Winkel, etwas langsamer, weiter Richtung Tor und weiter der Schuss des Schützen', () => {
    Object.assign(GRAZE, { on: true, p: 1 });
    for (let seed = 1; seed <= 40; seed++) {
      const { m, s, d, dir } = schuss(seed);
      bodyBlock(m);
      const { vel } = m.ball, v = Math.hypot(vel.x, vel.z);
      expect(m.events.map((e) => [e.type, e.playerId])).toEqual([['deflected', d.id]]);
      expect(v / 22).toBeGreaterThanOrEqual(GRAZE.keep[0] - 1e-9);
      expect(v / 22).toBeLessThanOrEqual(GRAZE.keep[1] + 1e-9);
      expect(Math.abs(Math.atan2(vel.z, vel.x * dir)) * (180 / Math.PI)).toBeLessThanOrEqual(GRAZE.turn + 1e-9);
      expect([m.ball.lastTouch, m.ball.lastAction, m.lastTouchTeam]).toEqual([s.id, 'shoot', 0]);
    }
  });

  it('geht er daneben, gibt es Ecke – ohne Berührung Abstoß', () => {
    for (const on of [true, false]) {
      Object.assign(GRAZE, { on, p: 1 });
      const { m, d, dir, hl } = schuss(3);
      if (on) bodyBlock(m);
      else d.pos.z = 9;
      restartFromOut(m, { type: 'out', line: 'end', x: dir * hl, z: 6 });
      expect(m.setPiece.type).toBe(on ? 'corner' : 'goalkick');
      expect(m.setPiece.team).toBe(on ? 0 : 1);
    }
  });

  it('ohne Schalter und auf kleinen Plätzen wie bisher', () => {
    Object.assign(GRAZE, { on: false, p: 1 });
    const a = schuss(5);
    bodyBlock(a.m);
    expect(a.m.events.map((e) => e.type)).toEqual(['block']);
    GRAZE.on = true;
    const b = schuss(5, PITCHES.park);
    bodyBlock(b.m);
    expect(b.m.events.some((e) => e.type === 'deflected')).toBe(false);
  });

  it('der Kommentar nennt das abgefälschte Tor', () => {
    const { m, s, d } = schuss(1), k = createCommentator(m, 1);
    k.feed([{ type: 'shot', playerId: s.id }, { type: 'deflected', playerId: d.id }, { type: 'goal', team: 0, scorerId: s.id, via: 'shoot' }]);
    expect(k.lines.some((l) => l.kind === 'goal' && /abgefälscht/.test(l.text))).toBe(true);
  });
});
