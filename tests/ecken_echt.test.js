// Ecken wie im echten Spiel (sim/cornerset.js CORNER_SET): Besetzung, Zielorte, Raumdecker. Nur Großfeld.
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { dist2d } from '../src/core/math.js';
import { CORNER_SET, cornerChoice, cornerOn, cornerPoints } from '../src/sim/cornerset.js';
import { unterwegs } from './aufgestellt.js';

const before = CORNER_SET.on;
afterEach(() => { CORNER_SET.on = before; });

// Erste Ecke eines Spiels kurz vor der Ausführung.
function firstCorner(venue, seeds) {
  for (const seed of seeds) {
    const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false });
    while (m.phase !== 'ended') {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      if (m.setPiece?.type === 'corner' && !m.setPiece.taken && !unterwegs(m)) return m;
    }
  }
  return null;
}
const inBox = (m, team) => {
  const s = attackDir(m, m.setPiece.team);
  return m.players.filter((p) => p.team === team && p.role !== 'gk' && m.pitch.halfLength - p.pos.x * s < 16.5 && Math.abs(p.pos.z) < 20.2).length;
};

describe('Ecken wie im echten Spiel', () => {
  it('gilt nur auf dem Großfeld', () => {
    CORNER_SET.on = true;
    expect(cornerOn({ pitch: PITCHES.grossfeld }, 'place')).toBe(true);
    expect(cornerOn({ pitch: PITCHES.sportplatz }, 'place')).toBe(false);
    CORNER_SET.on = false;
    expect(cornerOn({ pitch: PITCHES.grossfeld }, 'place')).toBe(false);
  });

  it('eingeschaltet stehen mindestens 8 Verteidiger und 5 Angreifer im Strafraum, die Raumdecker auf ihrem Platz', () => {
    CORNER_SET.on = true;
    const m = firstCorner('grossfeld', [900, 902, 903, 904, 905]);
    expect(m).not.toBeNull();
    const att = m.setPiece.team;
    expect(inBox(m, 1 - att)).toBeGreaterThanOrEqual(8);
    expect(inBox(m, att)).toBeGreaterThanOrEqual(5);
    expect(m.setPiece.zones).toHaveLength(CORNER_SET.zones.length);
    for (const z of m.setPiece.zones) expect(dist2d(m.players.find((p) => p.id === z.id).pos, z)).toBeLessThan(1);
  }, 240000);

  it('kein Verteidiger steht im anderen: mindestens 1 m Abstand', () => {
    CORNER_SET.on = true;
    const m = firstCorner('grossfeld', [900, 902, 903, 904, 905]);
    const d = m.players.filter((p) => p.team !== m.setPiece.team && p.role !== 'gk');
    for (const a of d) for (const b of d) if (a.id < b.id) expect(dist2d(a.pos, b.pos)).toBeGreaterThan(1);
  }, 240000);

  it('zwei Verteidiger gehen mit nach vorn, die anderen bleiben hinten', () => {
    CORNER_SET.on = true;
    const m = firstCorner('grossfeld', [900, 902, 903, 904, 905]);
    const runners = m.setPiece.runs.map((id) => m.players.find((p) => p.id === id));
    expect(runners).toHaveLength(CORNER_SET.runs.length);
    const backs = m.players.filter((p) => p.team === m.setPiece.team && p.role === 'def');
    const up = backs.filter((p) => runners.includes(p));
    expect(up).toHaveLength(CORNER_SET.backs);
    expect(Math.min(...up.map((p) => p.attrs.heading))).toBeGreaterThanOrEqual(Math.max(...backs.filter((p) => !up.includes(p) && p.id !== m.setPiece.takerId).map((p) => p.attrs.heading)));
  }, 240000);

  it('Orte liegen gespiegelt vor dem richtigen Tor, die Zielzonen im Strafraum', () => {
    const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
    for (const team of [0, 1]) for (const side of [-1, 1]) for (const [d, z] of Object.values(CORNER_SET.target)) {
      const [p] = cornerPoints(m, team, side, [[d, z]]);
      expect(m.pitch.halfLength - p.x * attackDir(m, team)).toBeCloseTo(d);
      expect(p.z * side).toBeCloseTo(z);
      expect(d).toBeLessThan(16.5);
    }
  });

  it('Verteilung der Zielzonen: 20 % kurz wie vorher, hohe Ecken meist in die Mitte', () => {
    const c = { near: 0, mid: 0, far: 0, short: 0 };
    for (let i = 0; i < 1000; i++) c[cornerChoice((i + 0.5) / 1000)]++;
    expect(c.short).toBe(200);
    expect(c.mid).toBeGreaterThan(c.near);
    expect(c.near).toBeGreaterThan(c.far);
  });
});
