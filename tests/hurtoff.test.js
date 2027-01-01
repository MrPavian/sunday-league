import { afterEach, describe, expect, it } from 'vitest';
import { CARRY, carryGoal, carryStart, carryStep, limpStart, limpUp } from '../src/render/hurtoff.js';
import { walkOffStep } from '../src/render/reactions.js';
import { rimSpots, stepRim } from '../src/render/rim.js';
import { PITCHES } from '../src/sim/pitch.js';

// Verletzte vom Platz bringen (nur Darstellung): Trage mit zwei Sanitätern, sonst humpeln.
const DT = 1 / 60, pitch = PITCHES.grossfeld;
const hurt = (kind, x = 5, z = 10) => ({ id: 'p1', team: 0, state: 'down', mustLeave: true, knock: { kind, out: true }, pos: { x, z } });

describe('Verletzte vom Platz bringen', () => {
  afterEach(() => (CARRY.on = false));

  it('Trage nur bei schweren Verletzungen, nur mit zwei Sanitätern am Rand und nur eingeschaltet', () => {
    const spots = rimSpots(pitch, 10), p = hurt('kreuzband');
    CARRY.on = false;
    expect(carryStart(p, p.pos, spots)).toBe(null);
    CARRY.on = true;
    expect(carryStart(p, p.pos, spots)).toMatchObject({ id: 'p1', side: 1 });
    expect(carryStart(hurt('zerrung'), p.pos, spots)).toBe(null);
    expect(carryStart(p, p.pos, rimSpots(pitch, 7))).toBe(null);
    expect(carryStart(p, { x: -20, z: 0 }, rimSpots(pitch, 8)).side).toBe(1); // ab Oberliga sitzen nur auf einer Seite zwei
  });

  it('die Sanitäter laufen hin, laden auf, tragen ihn über die Linie und gehen zurück auf ihre Bank', () => {
    CARRY.on = true;
    for (const [level, x, z] of [[10, 5, 30], [10, -40, -20], [8, -45, 33]]) {
      const spots = rimSpots(pitch, level), match = { pitch, players: [], ball: { pos: { x: 0, z: 0 } }, time: 0, phase: 'play' };
      const c = carryStart(hurt('meniskus', x, z), { x, z }, spots), memo = { carry: c };
      const crew = spots.filter((s) => s.rim === 'sani' && Math.sign(s.x) === c.side);
      const step = () => spots.forEach((s, i) => s.rim === 'sani' && stepRim(spots, i, (s.st ??= {}), match, DT, memo));
      let lifted = 0, up = 0, n = 0;
      for (; !c.done && n < 60 * 90; n++) {
        step();
        carryStep(c, spots, pitch, DT);
        if (c.load >= 1 && ++up > 30) for (const s of crew) { // nach einer halben Sekunde steht jeder an seinem Ende
          lifted++;
          expect(s.st.act).toBe('traegt');
          expect(Math.hypot(s.st.x - c.x, s.st.z - c.z)).toBeCloseTo(CARRY.grip, 0); // vorn und hinten an der Trage
        }
      }
      expect(lifted).toBeGreaterThan(0);
      expect(c.z).toBeLessThan(-pitch.halfWidth);
      expect(carryGoal({ ...c, side: -c.side }, spots, spots.indexOf(crew[0]))).toBe(null);
      memo.carry = null;
      for (let i = 0; i < 60 * 40; i++) step();
      for (const s of crew) expect(Math.hypot(s.st.x - s.x, s.st.z - s.z)).toBeLessThan(0.01);
    }
  });

  it('Humpeln: steht erst auf, geht langsam und verschwindet erst hinter der Linie', () => {
    const w = limpStart(pitch, { x: 3, z: 1 });
    expect(limpUp(w)).toBe(1);
    let o = walkOffStep(w, 0);
    for (let i = 0; i < 60 * 60 && !o.done; i++) o = walkOffStep(w, DT, o);
    expect(limpUp(w)).toBe(0);
    expect(o.done).toBe(true);
    expect(o.z).toBeGreaterThan(pitch.halfWidth);
  });
});
