// Ball beruhigen nach dem Ballgewinn (src/sim/settle.js SETTLE, docs/TAKTIK-KERN-15-BERUHIGEN.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { SETTLE, settleMate, settling } from '../src/sim/settle.js';

const keep = { ...SETTLE };
afterEach(() => Object.assign(SETTLE, keep));

// Team 0 hat den Ball vor 1 s an der Mittellinie gewonnen; behind Gegner stehen torseitig, die übrigen sind überspielt.
function scene({ behind = 8, style = 'kurzpass', pitch = PITCHES.grossfeld } = {}) {
  const m = createMatch({ seed: 8, pitch, human: false, aiCoach: false });
  m.phase = 'play';
  m.time = 20;
  m.plan[0].style = style;
  m.lostAt = [-9, 19];
  const s = attackDir(m, 0);
  const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
  const opp = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  const [carrier, back, front] = own;
  own.forEach((p, i) => (p.pos = { x: -40 * s, y: 0, z: -20 + 4 * i })); // weit weg, außer Reichweite
  carrier.pos = { x: 0, y: 0, z: 0 };
  m.ball.pos = { x: 0.4 * s, y: 0.11, z: 0 };
  back.pos = { x: -12 * s, y: 0, z: 0 }; // frei hinter dem Ball
  front.pos = { x: 12 * s, y: 0, z: 0 }; // vorn, aber gedeckt
  opp.forEach((o, i) => (o.pos = { x: (i < behind ? 25 : -45) * s, y: 0, z: -20 + 4 * i }));
  opp[0].pos = { x: 13 * s, y: 0, z: 0 };
  return { m, s, carrier, back, front };
}

describe('Ball beruhigen nach dem Ballgewinn', () => {
  it('ist an, aber nur für das Kurzpassspiel', () => {
    expect(keep.on).toBe(true);
    expect(keep.styles).toEqual({ kurzpass: 6 });
  });

  it('nur Kurzpassspiel, nur gegen einen geordneten Gegner, nur kurz nach dem Gewinn', () => {
    SETTLE.on = true;
    expect(settling(scene().m, 0)).toBe(true);
    expect(settling(scene({ behind: 4 }).m, 0)).toBe(false); // ungeordnet: kontern
    expect(settling(scene({ style: 'konter' }).m, 0)).toBe(false);
    expect(settling(scene({ pitch: PITCHES.sportplatz }).m, 0)).toBe(false);
    const late = scene().m;
    late.time = 19 + SETTLE.T + 0.1;
    expect(settling(late, 0)).toBe(false);
    SETTLE.on = false;
    expect(settling(scene().m, 0)).toBe(false);
  });

  it('spielt den freien Mann hinter dem Ball an, nicht den gedeckten vorn', () => {
    const { m, carrier, back } = scene();
    expect(settleMate(m, carrier)).toBe(back);
  });
});
