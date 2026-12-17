// Frei durch (ai/decide.js BREAKAWAY, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 12): Wer in der gegnerischen Hälfte keinen Feldspieler des
// Gegners mehr torseitig vor sich hat (Streifen ± wide m), legt nicht ab und spielt nicht ab, sondern geht aufs Tor.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { BREAKAWAY } from '../src/sim/ai/decide.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Pässe aus „frei durch“ (gleiche Bedingung wie clearRun in decide.js), Mannschaft 0 presst hoch (hohe Linie, mehr Raum dahinter).
function passesWhenFree(on, seconds = 900) {
  const keep = BREAKAWAY.on;
  BREAKAWAY.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(3002 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed: 21002, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'press', 'hoch', { by: 'ai' });
    let n = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) {
        if (e.type !== 'pass' || e.cross) continue;
        const p = m.players.find((q) => q.id === e.playerId);
        if (!p || p.role === 'gk') continue;
        const s = attackDir(m, p.team), x = e.from.x, z = e.from.z;
        if (x * s <= 0) continue;
        if (!m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && (o.pos.x - x) * s > -1 && Math.abs(o.pos.z - z) < BREAKAWAY.wide)) n++;
      }
      m.events.length = 0;
    }
    return n;
  } finally { BREAKAWAY.on = keep; }
}

describe('Frei durch', () => {
  it('Schalter an, Teile pass und run an, Spielwerte im Rahmen', () => {
    expect(BREAKAWAY.on).toBe(true);
    expect(BREAKAWAY.pass).toBe(true);
    expect(BREAKAWAY.run).toBe(true);
    expect(BREAKAWAY.wide).toBeGreaterThan(0);
    expect(BREAKAWAY.minSt).toBeGreaterThan(0);
    expect(BREAKAWAY.minSt).toBeLessThan(0.5);
  });

  it('wer frei durch ist, spielt kaum noch ab', () => {
    const off = passesWhenFree(false), on = passesWhenFree(true);
    expect(off).toBeGreaterThan(5);
    expect(on).toBeLessThan(off * 0.5);
  }, 120000);
});
