// Flanke erst, wenn Abnehmer im Strafraum sind (crosswait.js CROSS_WAIT, docs/FIS-2.0-34-FLANKE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { CROSS_WAIT, holdCross } from '../src/sim/crosswait.js';

const keep = { ...CROSS_WAIT };
afterEach(() => Object.assign(CROSS_WAIT, keep));

const scene = (pitch = PITCHES.grossfeld) => {
  const m = createMatch({ seed: 3, pitch, human: false });
  const s = attackDir(m, 0);
  const L = m.pitch.halfLength, W = m.pitch.halfWidth;
  const p = m.players.find((q) => q.team === 0 && q.role === 'mid');
  for (const q of m.players) if (q !== p) q.pos = { x: -s * 20, y: 0, z: 0 };
  p.pos = { x: s * (L - 18), y: 0, z: W * 0.8 };
  return { m, p, s, L, oppGoal: { x: s * L, z: 0 } };
};

describe('Flanke erst mit Abnehmern (CROSS_WAIT)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
    const { m, p, oppGoal } = scene();
    expect(holdCross(m, p, oppGoal)).toBe(false);
  });
  it('wartet unbedrängt ohne Abnehmer, nicht bedrängt, nicht mit zwei Abnehmern, nicht auf kleinen Plätzen', () => {
    CROSS_WAIT.on = true;
    let { m, p, s, L, oppGoal } = scene();
    expect(holdCross(m, p, oppGoal)).toBe(true);
    m.time += CROSS_WAIT.max + 0.1;
    expect(holdCross(m, p, oppGoal)).toBe(false); // höchstens max s je Anlauf
    ({ m, p, s, L, oppGoal } = scene());
    const opp = m.players.find((q) => q.team === 1 && q.role !== 'gk');
    opp.pos = { x: p.pos.x + 1, y: 0, z: p.pos.z };
    expect(holdCross(m, p, oppGoal)).toBe(false);
    ({ m, p, s, L, oppGoal } = scene());
    m.players.filter((q) => q.team === 0 && q !== p && q.role !== 'gk').slice(0, 2).forEach((q, i) => (q.pos = { x: s * (L - 8), y: 0, z: i * 3 }));
    expect(holdCross(m, p, oppGoal)).toBe(false);
    ({ m, p, s, L, oppGoal } = scene(PITCHES.rasenplatz));
    expect(holdCross(m, p, oppGoal)).toBe(false);
  });
});
