// FIS 2.0 Schritt 8c: Pressingauslöser (sim/intent.js INTENT.trigger, docs/FIS-2.0-11-PRESSING.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { INTENT, applyIntentDefence } from '../src/sim/intent.js';

const keep = { on: INTENT.on, cp: INTENT.counterpress.on, lane: INTENT.lane.on, trigger: { ...INTENT.trigger } };
afterEach(() => {
  INTENT.on = keep.on;
  INTENT.counterpress.on = keep.cp;
  INTENT.lane.on = keep.lane;
  Object.assign(INTENT.trigger, keep.trigger);
});

// Team 1 hat den Ball, spielt gerade einen Pass zu r. Zwei Spieler von Team 0 stehen nah bei r, der Rest weit weg.
function scene({ back = false, slow = false } = {}) {
  const m = createMatch({ seed: 6, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const t0 = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
  const t1 = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  t0.forEach((p, i) => (p.pos = { x: -s * 20, y: 0, z: -12 + i })); // weit weg
  t1.forEach((p, i) => (p.pos = { x: s * 20, y: 0, z: 12 - i }));
  const kicker = t1[0], r = t1[1];
  kicker.pos = { x: s * 2, y: 0, z: 0 };
  r.pos = { x: 0, y: 0, z: 3 };
  r.facing = { x: -s, z: 0 }; // Blick zum gegnerischen Tor (also nicht „mit dem Rücken“)
  t0[0].pos = { x: -s * 3, y: 0, z: 3 };
  t0[1].pos = { x: -s * 4, y: 0, z: 5 };
  m.ball.pos = { x: s * 1.5, y: 0.11, z: 0.5 };
  const v = slow ? 5 : 12;
  m.ball.vel = { x: back ? s * v : -s * v * 0.3, y: 0, z: back ? 0 : v };
  m.ball.lastTouch = kicker.id;
  m.lastTouchTeam = 1;
  m.pass = { targetId: r.id, kicker: kicker.id, team: 1, time: m.time };
  m.intent = [{ phase: 'GEGNER', since: 0 }, { phase: 'BESITZ', since: 0 }];
  m.tactics = Object.create(null);
  return { m, r, t0 };
}
const runners = (m, t0) => t0.filter((p) => m.tactics[p.id]?.type === 'run' && m.tactics[p.id].cp).map((p) => p.id);

describe('Pressingauslöser (INTENT.trigger)', () => {
  it('Schalter ist aus', () => {
    expect(keep.trigger.on).toBe(false);
  });
  it('Rückpass: die zwei Nächsten laufen sofort auf den Empfänger; ohne Schalter nicht', () => {
    for (const on of [false, true]) {
      INTENT.on = true;
      INTENT.counterpress.on = false;
      INTENT.lane.on = false;
      INTENT.trigger.on = on;
      const { m, t0 } = scene({ back: true });
      applyIntentDefence(m, 0, { used: [], pool: t0 });
      expect(runners(m, t0)).toEqual(on ? [t0[0].id, t0[1].id] : []);
      if (on) expect(m.trigStats).toEqual({ back: 1 });
    }
  });
  it('langsamer Pass löst aus, ein scharfer Pass nach vorn nicht', () => {
    INTENT.on = true;
    INTENT.counterpress.on = false;
    INTENT.lane.on = false;
    INTENT.trigger.on = true;
    const a = scene({ slow: true });
    applyIntentDefence(a.m, 0, { used: [], pool: a.t0 });
    expect(a.m.trigStats).toEqual({ slow: 1 });
    const b = scene();
    applyIntentDefence(b.m, 0, { used: [], pool: b.t0 });
    expect(b.m.trigStats).toBeUndefined();
    expect(runners(b.m, b.t0)).toEqual([]);
  });
});
