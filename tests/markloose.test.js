// FIS 2.0 Phase 4: Lockere Deckung ballfern (ai/team.js MARK_LOOSE, docs/FIS-2.0-19-INTEGRATION.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MARK_LOOSE, updateTactics } from '../src/sim/ai/team.js';

const keep = { ...MARK_LOOSE };
afterEach(() => Object.assign(MARK_LOOSE, keep));

// Team 1 hat den Ball weit weg. Ein Angreifer von Team 1 steht 1 m neben dem Zonenpunkt eines Verteidigers von Team 0 (also in
// dessen Zone, ballfern). Gemessen: Abstand des Deckungspunkts zum Angreifer, mit und ohne Schalter.
function markGap(on) {
  MARK_LOOSE.on = on;
  const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const t1 = m.players.filter((p) => p.team === 1 && p.role !== 'gk');
  const carrier = t1[0], att = t1[1];
  const s = m.sidesSwapped ? -1 : 1;
  m.ball.pos = { x: 12 * s, y: 0.11, z: 9 };
  carrier.pos = { x: 12.5 * s, y: 0, z: 9 };
  for (const o of t1.slice(1)) o.pos = { x: 12 * s, y: 0, z: -9 }; // weg aus allen Zonen
  m.ball.lastTouch = carrier.id;
  m.lastTouchTeam = 1;
  updateTactics(m, 1 / 60);
  const def = m.players.find((p) => p.team === 0 && p.role === 'def' && m.tactics[p.id]?.type === 'zone');
  const a = { x: m.tactics[def.id].x, z: m.tactics[def.id].z };
  att.pos = { x: a.x, y: 0, z: a.z + 1 };
  updateTactics(m, 1 / 60);
  const t = m.tactics[def.id];
  return { type: t.type, gap: Math.hypot(t.x - att.pos.x, t.z - att.pos.z), db: Math.hypot(att.pos.x - m.ball.pos.x, att.pos.z - m.ball.pos.z) };
}

describe('Lockere Deckung ballfern (MARK_LOOSE)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('ballfern: mit Schalter mehr Abstand zum Gegenspieler', () => {
    const off = markGap(false), on = markGap(true);
    expect(off.type).toBe('mark');
    expect(off.db).toBeGreaterThan(keep.near + 4); // ballfern
    expect(on.gap).toBeGreaterThan(off.gap + 0.5);
  });
});
