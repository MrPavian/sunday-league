// Befehl „Tempo rein“ (philosophy.js TEMPO_UP, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 20): nicht nur schneller entscheiden,
// sondern mit Lust auf den Pass in die Tiefe – mehr Steilpässe.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { TEMPO_UP } from '../src/sim/philosophy.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Steilpässe von Mannschaft 0 mit „Tempo rein“ in den ersten `seconds` Sekunden.
function throughPasses(on, seed, seconds = 900) {
  const keep = TEMPO_UP.on;
  TEMPO_UP.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'tempo', 'schnell', { by: 'ai' });
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
    }
    return m.log.passes.filter((p) => p.team === 0 && p.through && p.lofted !== 'cross').length;
  } finally { TEMPO_UP.on = keep; }
}

describe('Befehl Tempo rein', () => {
  it('Schalter an', () => {
    expect(TEMPO_UP.on).toBe(true);
  });

  it('mehr Steilpässe', () => {
    let off = 0, on = 0;
    for (let seed = 35001; seed < 35025; seed++) { // 24 statt 8 Startwerte (Nutzerentscheid 2026-12-26; mit 8 zu wenige Steilpässe für die Schwelle)
      off += throughPasses(false, seed);
      on += throughPasses(true, seed);
    }
    expect(off).toBeGreaterThan(10);
    expect(on).toBeGreaterThan(off * 1.2);
  }, 480000);
});
