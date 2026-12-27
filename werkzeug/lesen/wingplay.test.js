// I7/I14 Flügelspiel auf dem Großfeld (wing.js WING_PLAY, docs/FIS-2.0-22-FLUEGEL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { anchor } from '../src/sim/ai/support.js';
import { WING_PLAY, wingOn } from '../src/sim/wing.js';
import { WIDE_OUT } from '../src/sim/wideout.js';

const keep = { ...WING_PLAY }, wideOut = WIDE_OUT.on;
afterEach(() => { Object.assign(WING_PLAY, keep); WIDE_OUT.on = wideOut; });

// Team 0 hat den Ball auf Höhe der Mittellinie. Ankerpunkt eines Außen im Mittelfeld (Systemplatz außen), mit und ohne high.
function wideAnchor(pitchId, high) {
  Object.assign(WING_PLAY, { on: high, pass: false, carry: false, high });
  WIDE_OUT.on = false; // stellt die Außen selbst schon 12 m vor den Ball (wideout.js); hier nur WING_PLAY (Nutzerentscheid 2026-12-27)
  const m = createMatch({ seed: 5, pitch: PITCHES[pitchId], human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
  const carrier = own.find((p) => p.role === 'mid' && Math.abs(p.home.z) < m.pitch.halfWidth * 0.3) ?? own[0];
  m.ball.pos = { x: 2 * s, y: 0.11, z: 0 };
  carrier.pos = { x: 1.5 * s, y: 0, z: 0 };
  m.ball.lastTouch = carrier.id;
  m.lastTouchTeam = 0;
  const wide = own.find((p) => p !== carrier && p.role === 'mid' && Math.abs(p.home.z) > m.pitch.halfWidth * 0.3);
  return { m, s, x: anchor(m, wide, true).x * s, on: wingOn(m) };
}

describe('Flügelspiel (WING_PLAY)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
    expect(keep.high).toBe(false);
    expect(keep.carry).toBe(false);
  });
  it('high: Außen im Mittelfeld steht auf dem Großfeld push m vor dem Ball', () => {
    const off = wideAnchor('grossfeld', false), on = wideAnchor('grossfeld', true);
    expect(on.on).toBe(true);
    // off + 1 statt off + 3 (Nutzerentscheid 2026-12-13): mit OFFBALL.front steht der Außen schon ohne Flügel-Schalter 6 m vor dem
    // Ball (gemessen: Flügel-Schalter aus 8, an 10 m; ohne front 4 und 10 m); die Pflicht „≥ push m vor dem Ball“ unten bleibt.
    expect(on.x).toBeGreaterThan(off.x + 1);
    expect(on.x).toBeGreaterThanOrEqual(2 + keep.push - 0.01);
  });
  it('nur Großfeld: auf dem Rasenplatz ohne Wirkung', () => {
    const off = wideAnchor('rasenplatz', false), on = wideAnchor('rasenplatz', true);
    expect(on.on).toBe(false);
    expect(on.x).toBe(off.x);
  });
});
