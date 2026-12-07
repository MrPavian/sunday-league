// Verhalten der Spielerrollen (roleplay.js ROLE_PLAY, docs/FIS-2.0-27-ROLLENSPIEL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { anchor } from '../src/sim/ai/support.js';
import { teamRoles } from '../src/sim/roles.js';
import { ROLE_PLAY, roleOf } from '../src/sim/roleplay.js';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { systemFormation } from '../src/sim/tactics.js';

const keep = { ...ROLE_PLAY };
afterEach(() => Object.assign(ROLE_PLAY, keep));

const match433 = () => {
  const roles = systemFormation(11, '4-3-3').map((f) => f.role);
  const team = (k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(70 + k), TEAM_PRESETS[k], roles).players, tactic: { system: '4-3-3', style: 'ausgewogen' } });
  const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false, teams: [team(0), team(1)] });
  m.phase = 'play';
  m.controlledId = null;
  return m;
};

describe('Verhalten der Spielerrollen (ROLE_PLAY)', () => {
  it('Standard: layoff und six an, Rest aus (Nutzerentscheid 2026-12-07)', () => {
    expect(keep.on).toBe(true);
    expect(keep.layoff).toBe(true);
    expect(keep.six).toBe(true);
    expect(keep.build).toBe(false);
    expect(keep.dist).toBe(false);
    expect(keep.fb).toBe(false);
  });
  it('fb: Außenverteidiger rückt bei Ball in der gegnerischen Hälfte auch ohne offensiven Stil auf', async () => {
    const { overlap } = await import('../src/sim/ai/support.js');
    const m = match433();
    const av = m.players.find((p) => p.team === 0 && roleOf(m, p) === 'AV');
    const s = attackDir(m, 0);
    m.ball.pos = { x: 12 * s, y: 0.11, z: Math.sign(av.home.z) * 15 };
    m.ball.lastTouch = m.players.find((p) => p.team === 0 && p.role === 'mid').id;
    Object.assign(ROLE_PLAY, { on: false });
    const off = overlap(m, av);
    Object.assign(ROLE_PLAY, { on: true, layoff: false, fb: true });
    expect(overlap(m, av)).toBeGreaterThan(off);
    expect(overlap(m, av)).toBeGreaterThanOrEqual(keep.fbJ);
  });
  it('roleOf liefert die Feinrolle aus roles.js', () => {
    const m = match433();
    const map = teamRoles(m, 0);
    for (const p of m.players.filter((q) => q.team === 0)) expect(roleOf(m, p)).toBe(map.get(p.id).role);
  });
  it('six: der 6er steht tiefer', () => {
    const m = match433();
    const six = m.players.find((p) => roleOf(m, p) === '6');
    expect(six).toBeTruthy();
    const s = attackDir(m, six.team);
    m.ball.pos = { x: 0, y: 0.11, z: 0 };
    m.ball.lastTouch = m.players.find((p) => p.team === six.team && p !== six && p.role !== 'gk').id;
    Object.assign(ROLE_PLAY, { on: false });
    const off = anchor(m, six, true).x * s;
    Object.assign(ROLE_PLAY, { on: true, layoff: false, six: true });
    const on = anchor(m, six, true).x * s;
    expect(on).toBeLessThan(off - 1);
  });
  it('build: Torwart hält den Ball – IV an der Strafraumgrenze', () => {
    const m = match433();
    const gk = m.players.find((p) => p.team === 0 && p.role === 'gk');
    const iv = m.players.find((p) => p.team === 0 && roleOf(m, p) === 'IV');
    m.ball.holder = gk.id;
    m.ball.lastTouch = gk.id;
    const s = attackDir(m, 0);
    Object.assign(ROLE_PLAY, { on: true, layoff: false, build: true });
    const a = anchor(m, iv, true);
    expect(a.x * s).toBeCloseTo(-m.pitch.halfLength + keep.bDepth, 5);
    expect(Math.abs(a.z)).toBeCloseTo(m.pitch.halfWidth * keep.bWide, 5);
  });
});
