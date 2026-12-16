// FIS 2.0 Phase 4: Ein- und zweikontaktiges Spiel (ai/decide.js QUICK_PLAY, docs/FIS-2.0-20-SCHNELLSPIEL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { QUICK_PLAY, outfieldIntent } from '../src/sim/ai/decide.js';

const keep = { ...QUICK_PLAY };
afterEach(() => Object.assign(QUICK_PLAY, keep));

// Team 0 führt den Ball frei im Mittelfeld; alle Gegner weit weg, ein Mitspieler 8 m schräg hinter ihm frei, keiner vorn.
function scene() {
  const m = createMatch({ seed: 9, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const t0 = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
  const carrier = t0[0], mate = t0[1];
  for (const p of m.players) if (p !== carrier && p.role !== 'gk') p.pos = { x: -s * 15, y: 0, z: p.team ? 14 : -14 };
  m.ball.pos = { x: 0, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  carrier.pos = { x: -s * 0.4, y: 0, z: 0 };
  carrier.decideTimer = 0;
  mate.pos = { x: -s * 6, y: 0, z: 5 };
  m.ball.lastTouch = carrier.id;
  m.ball.lastAction = 'dribble';
  m.lastTouchTeam = 0;
  m.chasers = [carrier.id, null];
  return { m, carrier };
}
// Wie oft spielt er in dieser Lage ab (über Seeds des Zufalls gemittelt)?
function passRate(on, circ) {
  QUICK_PLAY.on = on;
  QUICK_PLAY.circ = circ;
  let n = 0;
  for (let k = 0; k < 40; k++) {
    const { m, carrier } = scene();
    for (let j = 0; j < k; j++) m.rng.next();
    outfieldIntent(m, carrier, 1 / 60);
    if (carrier.pending?.type === 'pass') n++;
  }
  return n / 40;
}

describe('Ein- und zweikontaktiges Spiel (QUICK_PLAY)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
    expect(keep.direct).toBe(false);
  });
  it('direct: circ spielt den sicheren Mitspieler direkt an (#19)', () => {
    QUICK_PLAY.on = true;
    QUICK_PLAY.circ = 1;
    QUICK_PLAY.direct = true;
    let hit = 0;
    for (let k = 0; k < 40; k++) {
      const { m, carrier } = scene();
      for (let j = 0; j < k; j++) m.rng.next();
      outfieldIntent(m, carrier, 1 / 60);
      const mate = m.players.find((p) => p.team === 0 && p.role !== 'gk' && p !== carrier && Math.abs(p.pos.z - 5) < 1e-9);
      if (carrier.pending?.type === 'pass' && carrier.pending.targetId === mate.id && !carrier.pending.optional) hit++;
    }
    expect(hit).toBeGreaterThan(0);
  });
  it('circ: ohne Druck spielt er öfter quer oder zurück ab', () => {
    const off = passRate(false, keep.circ), on = passRate(true, 1);
    expect(on).toBeGreaterThan(off);
  });
  it('tempo: bessere Spieler entscheiden schneller neu', () => {
    const timer = (on) => {
      QUICK_PLAY.on = on;
      QUICK_PLAY.circ = 0;
      const { m, carrier } = scene();
      outfieldIntent(m, carrier, 1 / 60);
      return carrier.decideTimer;
    };
    expect(timer(true)).toBeLessThan(timer(false));
  });
});
