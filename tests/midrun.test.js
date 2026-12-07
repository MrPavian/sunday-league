// Der 8er rückt nach (midrun.js MID_RUN, docs/FIS-2.0-35-ACHTER.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { anchor } from '../src/sim/ai/support.js';
import { roleOf } from '../src/sim/roleplay.js';
import { MID_RUN } from '../src/sim/midrun.js';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { systemFormation } from '../src/sim/tactics.js';

const keep = { ...MID_RUN };
afterEach(() => Object.assign(MID_RUN, keep));

const match433 = () => {
  const roles = systemFormation(11, '4-3-3').map((f) => f.role);
  const team = (k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(70 + k), TEAM_PRESETS[k], roles).players, tactic: { system: '4-3-3', style: 'ausgewogen' } });
  const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false, teams: [team(0), team(1)] });
  m.phase = 'play';
  m.controlledId = null;
  return m;
};

describe('Der 8er rückt nach (MID_RUN)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('Ball im letzten Drittel: genau ein 8er läuft in den Strafraum', () => {
    const m = match433();
    const s = attackDir(m, 0);
    const eights = m.players.filter((p) => p.team === 0 && roleOf(m, p) === '8');
    expect(eights.length).toBeGreaterThanOrEqual(2);
    m.ball.pos = { x: s * (m.pitch.halfLength - 25), y: 0.11, z: 10 };
    m.ball.lastTouch = m.players.find((p) => p.team === 0 && p.role === 'fwd').id;
    m.defLine = [m.pitch.halfLength * -s, m.pitch.halfLength * s];
    const off = eights.map((p) => anchor(m, p, true));
    expect(off.some((a) => a.box)).toBe(false);
    MID_RUN.on = true;
    const on = eights.map((p) => anchor(m, p, true));
    expect(on.filter((a) => a.box).length).toBe(1);
    const i = on.findIndex((a) => a.box);
    expect(on[i].x * s).toBeGreaterThan(off[i].x * s);
    expect(Math.sign(on[i].z)).toBe(-1); // ballferne Seite
  });
});
