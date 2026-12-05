// FIS 2.0 Schritt 9: Pressingresistenz (ai/decide.js PRESS_RESIST, docs/FIS-2.0-14-PRESSRESIST.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { PRESS_RESIST, pressComing, outfieldIntent } from '../src/sim/ai/decide.js';

const keep = { ...PRESS_RESIST };
afterEach(() => Object.assign(PRESS_RESIST, keep));

// Team 0 führt den Ball in der Mitte, ein Gegner steht gap m davor und läuft mit speed m/s auf ihn zu.
function scene(gap, speed) {
  const m = createMatch({ seed: 6, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0);
  const carrier = m.players.find((p) => p.team === 0 && p.role !== 'gk');
  const opp = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  for (const o of m.players) if (o !== carrier && o !== opp) o.pos = { x: 0, y: 0, z: 30 + o.id }; // aus dem Weg
  m.ball.pos = { x: 0, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  carrier.pos = { x: -s * 0.5, y: 0, z: 0 };
  carrier.vel = { x: 0, y: 0, z: 0 };
  opp.pos = { x: carrier.pos.x + s * gap, y: 0, z: 0 };
  opp.vel = { x: -s * speed, y: 0, z: 0 };
  m.chasers = [carrier.id, null];
  return { m, carrier };
}

describe('Pressingresistenz (PRESS_RESIST)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('pressComing: anlaufender Gegner ja, stehender auf Abstand nein, sehr naher ja', () => {
    expect(pressComing(scene(4, 6).m, scene(4, 6).carrier)).toBe(true); // 1,8 m bis 2,2 m bei 6 m/s = 0,3 s
    const a = scene(4, 0);
    expect(pressComing(a.m, a.carrier)).toBe(false);
    const b = scene(4, 2); // 0,9 s > ttc
    expect(pressComing(b.m, b.carrier)).toBe(false);
    const c = scene(2, 0);
    expect(pressComing(c.m, c.carrier)).toBe(true);
    const d = scene(8, 8); // außerhalb radius
    expect(pressComing(d.m, d.carrier)).toBe(false);
  });
  it('Mit Schalter kürzt der Ballführende die Bedenkzeit, ohne Schalter nicht', () => {
    for (const on of [false, true]) {
      PRESS_RESIST.on = on;
      const { m, carrier } = scene(4, 6);
      carrier.decideTimer = 0.7;
      outfieldIntent(m, carrier, 1 / 60);
      if (on) expect(carrier.decideTimer).toBeLessThanOrEqual(PRESS_RESIST.quick);
      else expect(carrier.decideTimer).toBeGreaterThan(PRESS_RESIST.quick);
    }
  });
});
