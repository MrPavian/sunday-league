// Ball annehmen statt sofort weiterleiten, abbremsen vor dem Rückpass (src/sim/takeball.js TAKE, docs/TAKTIK-KERN-16-BALLANNAHME.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { tryExecute } from '../src/sim/actions.js';
import { TAKE, mustTurn, takeTime } from '../src/sim/takeball.js';

const keep = TAKE.on;
afterEach(() => (TAKE.on = keep));

// Spieler [1] hat gerade einen Pass von [0] angenommen; der nächste Gegner steht gap m entfernt, alle anderen weit weg.
function scene({ gap = 12, pitch = PITCHES.grossfeld, seed = 4 } = {}) {
  const m = createMatch({ seed, pitch, human: false, aiCoach: false });
  m.phase = 'play';
  m.time = 20;
  const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk'), opp = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  own.forEach((p, i) => (p.pos = { x: -30, y: 0, z: -20 + 4 * i }));
  opp.forEach((o, i) => (o.pos = { x: 40, y: 0, z: -20 + 4 * i }));
  const [mate, p] = own;
  p.pos = { x: 0, y: 0, z: 0 };
  opp[0].pos = { x: gap, y: 0, z: 0 };
  m.ball.pos = { x: 0.4, y: 0.11, z: 0 };
  m.lastPass = { playerId: mate.id, team: 0, time: 19 };
  return { m, p, mate };
}

describe('Ball annehmen', () => {
  it('Schalter an, mit Abbremsen (Nutzerentscheid 2026-12-26)', () => {
    expect(keep).toBe(true);
    expect(TAKE.turn.on).toBe(true);
  });

  // 400 Annahmen je Abstand; Standardfehler höchstens 2,5 Punkte, geprüft auf ±8.
  const direct = (gap) => {
    const { m, p } = scene({ gap });
    let n = 0;
    for (let i = 0; i < 400; i++) {
      m.lastPass = { ...m.lastPass };
      if (!takeTime(m, p)) n++;
    }
    return n / 400;
  };

  it('spielt mit Gegner am Mann oft direkt weiter, mit viel Platz fast nie', () => {
    TAKE.on = true;
    expect(Math.abs(direct(2) - 0.59)).toBeLessThan(0.08);
    expect(Math.abs(direct(12) - 0.05)).toBeLessThan(0.08);
  });

  it('gilt einmal je Pass, nur auf dem Großfeld, nicht für den eigenen Ball und nur mit Schalter', () => {
    TAKE.on = true;
    const { m, p } = scene();
    takeTime(m, p);
    expect(takeTime(m, p)).toBe(0);
    m.lastPass = { playerId: p.id, team: 0, time: 19 };
    expect(takeTime(m, p)).toBe(0);
    const small = scene({ pitch: PITCHES.sportplatz });
    expect(takeTime(small.m, small.p)).toBe(0);
    TAKE.on = false;
    const off = scene();
    expect(takeTime(off.m, off.p)).toBe(0);
  });
});

describe('Abbremsen vor dem Rückpass', () => {
  it('im Lauf nach hinten erst abbremsen, nach vorn oder langsam sofort', () => {
    TAKE.on = true;
    const { m, p, mate } = scene();
    p.vel = { x: 5, y: 0, z: 0 };
    expect(mustTurn(m, p, mate)).toBe(true); // Mitspieler hinter ihm
    expect(mustTurn(m, p, { pos: { x: 10, y: 0, z: 5 } })).toBe(false);
    p.vel = { x: 0.5, y: 0, z: 0 };
    expect(mustTurn(m, p, mate)).toBe(false);
  });

  it('der Pass wird aufgeschoben und nach dem Abbremsen gespielt', () => {
    TAKE.on = true;
    const { m, p, mate } = scene({ gap: 30 });
    mate.pos = { x: -10, y: 0, z: 0 };
    m.ball.lastTouch = p.id;
    m.ball.lastAction = 'dribble';
    p.attrs = { ...p.attrs, technique: 1 };
    p.facing = { x: 1, z: 0 };
    p.vel = { x: 5, y: 0, z: 0 };
    m.ball.vel = { x: 5, y: 0, z: 0 };
    p.pending = { type: 'pass', targetId: mate.id, ttl: 0.3, cone: -1 };
    tryExecute(m, p);
    expect(p.pending?.turning).toBe(true);
    expect(m.lastPass.playerId).toBe(mate.id); // noch nicht gespielt
    let v = null;
    for (let i = 0; i < 60 && v == null; i++) {
      stepMatch(m, undefined, 1 / 60);
      if (m.lastPass.playerId === p.id) v = Math.hypot(p.vel.x, p.vel.z);
    }
    expect(v).not.toBeNull();
    expect(v).toBeLessThan(TAKE.turn.v + 0.2);
  });
});
