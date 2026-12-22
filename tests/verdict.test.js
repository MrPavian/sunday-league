// Ein Satz zum Spiel (sim/verdict.js, ROADMAP Punkt 51): warum gewonnen, verloren oder Remis.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { matchVerdict } from '../src/sim/verdict.js';

function play(seed) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = systemFormation(format, t0.system).map((f) => f.role);
  const m = createMatch({ seed, pitch, human: false, aiCoach: false,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
  }
  return m;
}

describe('Ein Satz zum Spiel', () => {
  it('passt zum Ergebnis und nennt die Schüsse, aus beiden Sichten', () => {
    for (const seed of [1, 2, 3]) {
      const m = play(seed);
      for (const team of [0, 1]) {
        const v = matchVerdict(m, team);
        const d = m.score[team] - m.score[1 - team];
        expect(v).toMatch(d > 0 ? /[Gg]ewonnen/ : d < 0 ? /(verloren|besser)/ : /(Remis|Punkt)/);
        expect(v).toContain(`${m.stats.teams[team].shots}:${m.stats.teams[1 - team].shots}`);
        expect(v.endsWith('.')).toBe(true);
      }
    }
  }, 240000);

  it('ohne eigene Mannschaft kein Satz', () => {
    expect(matchVerdict({ log: {}, stats: {} }, null)).toBe('');
  });
});
