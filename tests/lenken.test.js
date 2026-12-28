import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { orderOf, setOrder } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { createCareer, humanClub, setClubPlan, tacticOf } from '../src/career/career.js';

// Wie weit steht der Absichernde neben der Linie Ball – eigenes Tor (Meter, + = zur Platzmitte hin)? Nur bei Gegnerball an der Seite.
function coverOffsets(platz, order) {
  const pitch = PITCHES[platz], m = createMatch({ seed: 4711, pitch, human: false }), off = [];
  if (order) setOrder(m, 0, 'guard', order);
  const goalX = () => -attackDir(m, 0) * pitch.halfLength;
  for (let i = 0; i < 60 * 150; i++) {
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    const b = m.ball.pos, gx = goalX();
    if (m.phase !== 'play' || (m.setPiece && !m.setPiece.taken) || Math.abs(b.z) < pitch.halfWidth * 0.3 || Math.abs(b.x - gx) < pitch.halfLength * 0.7) continue;
    for (const p of m.players) {
      const t = p.team === 0 ? m.tactics[p.id] : null;
      if (t?.type !== 'cover') continue;
      const k = (t.x - b.x) / (gx - b.x); // Lage auf der Linie Ball – Tor
      if (k > 0) off.push((b.z * (1 - k) - t.z) * Math.sign(b.z));
    }
  }
  off.sort((a, b) => a - b);
  return { n: off.length, median: off[off.length >> 1] };
}

describe('Lenken: „Nach außen lenken“ und „Zentrum zumachen“ (Master-Test B2)', () => {
  it('„Nach außen lenken“ gibt es erst im 11 gegen 11', () => {
    for (const [id, pitch] of Object.entries(PITCHES)) {
      const m = createMatch({ seed: 1, pitch, human: false });
      expect(setOrder(m, 0, 'guard', 'aussen'), id).toBe(pitch.format >= 11);
      expect(orderOf(m, 0, 'guard'), id).toBe(pitch.format >= 11 ? 'aussen' : null);
      expect(setOrder(m, 0, 'guard', 'zentrum'), id).toBe(true);
    }
  });

  it('ein gespeicherter Spielplan behält ihn, stellt ihn auf kleinen Plätzen aber nicht auf', () => {
    const c = createCareer({ seed: 5 }), club = humanClub(c);
    setClubPlan(c, 'guard', 'aussen');
    setClubPlan(c, 'press', 'hoch');
    expect(tacticOf(club, 5).orders).toEqual({ press: 'hoch' });
    expect(tacticOf(club, 9).orders).toEqual({ press: 'hoch' });
    expect(tacticOf(club, 11).orders).toEqual({ guard: 'aussen', press: 'hoch' });
  });

  it('kleine Plätze: beim Zumachen des Zentrums rückt er nur leicht zur Mitte', () => {
    for (const platz of ['rasenplatz', 'sportplatz']) {
      const o = coverOffsets(platz, 'zentrum');
      expect(o.median, platz).toBeGreaterThan(0.3);
      expect(o.median, platz).toBeLessThan(PITCHES[platz].halfWidth * 0.2);
    }
  });
});
