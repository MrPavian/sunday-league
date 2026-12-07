// Pass in die Tiefe bis in den Strafraum (deeppass.js DEEP_PASS, docs/FIS-2.0-30-TIEFE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { DEEP_PASS, deepOn } from '../src/sim/deeppass.js';
import { OFFSIDE_SENSE, throughTarget } from '../src/sim/ai/decide.js';

const keep = { ...DEEP_PASS };
const sense = OFFSIDE_SENSE.on;
afterEach(() => { Object.assign(DEEP_PASS, keep); OFFSIDE_SENSE.on = sense; });

describe('Pass in die Tiefe (DEEP_PASS)', () => {
  it('Standard: an (Nutzerentscheid 2026-12-07)', () => {
    expect(keep.on).toBe(true);
  });
  it('nur auf dem Großfeld', () => {
    expect(deepOn(createMatch({ seed: 1, pitch: PITCHES.grossfeld, human: false }))).toBe(true);
    expect(deepOn(createMatch({ seed: 1, pitch: PITCHES.rasenplatz, human: false }))).toBe(false);
    expect(deepOn(createMatch({ seed: 1, pitch: PITCHES.sportplatz, human: false }))).toBe(false);
  });
  it('gleicher Empfänger, Zielpunkt nie flacher, oft tiefer', () => {
    const m = createMatch({ seed: 4, pitch: PITCHES.grossfeld, human: false, aiCoach: false });
    OFFSIDE_SENSE.on = false; // ohne Zufall in throughTarget
    let both = 0, deeper = 0;
    for (let i = 0; i < 60 * 240 && m.phase !== 'ended'; i++) {
      stepMatch(m, undefined, 1 / 60);
      if (i % 15 || m.phase !== 'play') continue;
      const p = m.players.find((q) => q.id === m.ball.lastTouch);
      if (!p || p.role === 'gk') continue;
      DEEP_PASS.on = false;
      const off = throughTarget(m, p);
      DEEP_PASS.on = true;
      const on = throughTarget(m, p);
      DEEP_PASS.on = false;
      expect(!!on).toBe(!!off);
      if (!off) continue;
      both++;
      const s = attackDir(m, p.team);
      expect(on.target).toBe(off.target);
      expect(on.margin).toBe(off.margin);
      expect(on.point.x * s).toBeGreaterThanOrEqual(off.point.x * s);
      if (on.point.x * s > off.point.x * s + 1) deeper++;
    }
    expect(both).toBeGreaterThan(10);
    expect(deeper).toBeGreaterThan(0);
  }, 120000);
});
