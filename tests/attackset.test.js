// Angriff gegen den geordneten Gegner (attack.js ATTACK_SET, docs/FIS-2.0-25-ANGRIFF.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { anchor } from '../src/sim/ai/support.js';
import { ATTACK_SET, inBox } from '../src/sim/attack.js';
import { BOX_PLAY } from '../src/sim/boxplay.js';

const keep = { ...ATTACK_SET }, boxOn = BOX_PLAY.on;
afterEach(() => { Object.assign(ATTACK_SET, keep); BOX_PLAY.on = boxOn; });

describe('Angriff gegen den geordneten Gegner (ATTACK_SET)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
    expect(keep.ahead).toBe(false);
  });
  it('inBox: Strafraum auf dem Großfeld 16,5 m tief, 40,3 m breit', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });
    const L = m.pitch.halfLength;
    expect(inBox(m, { x: L - 10, z: 0 }, 1)).toBe(true);
    expect(inBox(m, { x: L - 17, z: 0 }, 1)).toBe(false);
    expect(inBox(m, { x: L - 10, z: 19 }, 1)).toBe(true);
    expect(inBox(m, { x: L - 10, z: 21 }, 1)).toBe(false);
    expect(inBox(m, { x: -L + 5, z: 0 }, -1)).toBe(true);
    expect(inBox(m, { x: -L + 5, z: 0 }, 1)).toBe(false);
  });
  it('box: Ball zentral im Angriffsdrittel – Stürmer läuft in den Strafraum', () => {
    BOX_PLAY.on = false; // sonst besetzt boxplay.js den Strafraum schon ohne ATTACK_SET
    const run = (on) => {
      Object.assign(ATTACK_SET, { on, box: true, ahead: false });
      const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });
      m.phase = 'play';
      m.controlledId = null;
      const s = attackDir(m, 0), L = m.pitch.halfLength;
      const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk');
      const carrier = own.find((p) => p.role === 'mid');
      const fwd = own.find((p) => p.role === 'fwd');
      m.ball.pos = { x: (L / 3 + 5) * s, y: 0.11, z: 0 };
      carrier.pos = { x: m.ball.pos.x, y: 0, z: 0 };
      fwd.pos = { x: m.ball.pos.x - 12 * s, y: 0, z: 8 };
      m.ball.lastTouch = carrier.id;
      m.lastTouchTeam = 0;
      return anchor(m, fwd, true);
    };
    const off = run(false), on = run(true);
    expect(off.box).toBeFalsy();
    expect(on.box).toBe(true);
  });
});
