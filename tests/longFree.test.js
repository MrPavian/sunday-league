// Langer Ball nur zum freien Stürmer (Balancing-QA V2, docs/BALANCING-QA-14-V2-STYLES.md).
import { afterEach, describe, expect, it } from 'vitest';
import { LONG_FREE, strikerFree } from '../src/sim/ai.js';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const SAVED = { ...LONG_FREE };
afterEach(() => Object.assign(LONG_FREE, SAVED));

const setup = (gap) => {
  const m = createMatch({ seed: 3, pitch: PITCHES.ascheplatz, human: false });
  const fwd = m.players.find((p) => p.team === 0 && p.role === 'fwd');
  const opp = m.players.filter((p) => p.team === 1);
  opp.forEach((o, i) => { o.pos.x = -fwd.pos.x - 15 + i; o.pos.z = 0; }); // alle Gegner weit weg
  opp[0].pos.x = fwd.pos.x + gap;
  opp[0].pos.z = fwd.pos.z;
  return { m, fwd, opp };
};

describe('LONG_FREE', () => {
  it('ist eingeschaltet', () => {
    expect(LONG_FREE.on).toBe(true);
    expect(LONG_FREE.radius).toBeGreaterThan(0);
  });

  it('Stürmer mit Gegner im Radius gilt als gedeckt, außerhalb als frei', () => {
    const near = setup(LONG_FREE.radius - 0.5);
    expect(strikerFree(near.m, near.fwd)).toBe(false);
    const far = setup(LONG_FREE.radius + 0.5);
    expect(strikerFree(far.m, far.fwd)).toBe(true);
  });

  it('Mitspieler zählen nicht, ein Gegner außer Gefecht auch nicht', () => {
    const s = setup(LONG_FREE.radius - 1);
    s.opp[0].state = 'down';
    const mate = s.m.players.find((p) => p.team === 0 && p.id !== s.fwd.id && p.role !== 'gk');
    mate.pos.x = s.fwd.pos.x + 1;
    mate.pos.z = s.fwd.pos.z;
    expect(strikerFree(s.m, s.fwd)).toBe(true);
  });

  it('Schalter aus: immer frei', () => {
    const s = setup(0.5);
    LONG_FREE.on = false;
    expect(strikerFree(s.m, s.fwd)).toBe(true);
  });
});
