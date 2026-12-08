// Kette fällt zügig zurück (linedrop.js LINE_DROP, docs/FIS-2.0-39-KETTE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { outfieldIntent } from '../src/sim/ai/decide.js';
import { LINE_DROP } from '../src/sim/linedrop.js';

const keep = { ...LINE_DROP };
afterEach(() => Object.assign(LINE_DROP, keep));

// Verteidiger ohne Ball, Linienziel 3 m hinter ihm, Ball weit weg beim Gegner.
const intent = () => {
  const m = createMatch({ seed: 4, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const d = m.players.find((p) => p.team === 0 && p.role === 'def');
  const s = attackDir(m, 0);
  const opp = m.players.find((p) => p.team === 1 && p.role === 'fwd');
  m.ball.pos = { x: s * 20, y: 0.11, z: 10 };
  opp.pos = { x: s * 20, y: 0, z: 10.5 };
  m.ball.lastTouch = opp.id;
  m.lastTouchTeam = 1;
  d.pos = { x: -s * 20, y: 0, z: 0 };
  d.stamina = 1;
  m.tactics = Object.create(null);
  m.tactics[d.id] = { type: 'zone', x: d.pos.x - s * 3, z: 0 };
  return outfieldIntent(m, d, 1 / 60);
};

describe('Kette fällt zügig zurück (LINE_DROP)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('Linienziel hinter dem Verteidiger: mit Schalter Sprint, ohne nicht', () => {
    expect(intent().sprint).toBe(false);
    LINE_DROP.on = true;
    expect(intent().sprint).toBe(true);
  });
});
