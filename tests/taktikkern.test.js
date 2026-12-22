// Taktik-Kern (ROADMAP 63, src/sim/tacticcore.js TACTIC_CORE, docs/TAKTIK-KERN-05-KERN.md): Teil A1 + retreat – im geordneten Block
// arbeiten die Stürmer mit, der Block wird kürzer. Gemessen (200 Spiele je Spielweise): Mittelfeldblock 40,6 → 25,9 m.
// Schalter aus: Spiel unverändert (scripts/fis-hash.mjs bitgleich).
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { phaseOf } from '../src/sim/phases.js';
import { attackDir } from '../src/sim/players.js';
import { TACTIC_CORE } from '../src/sim/tacticcore.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

function blockLength(on, seed = 4300, seconds = 400) {
  const keep = { on: TACTIC_CORE.on, retreat: TACTIC_CORE.block.retreat };
  TACTIC_CORE.on = on;
  TACTIC_CORE.block.retreat = true;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    let sum = 0, n = 0, next = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      if (m.time < next) continue;
      next = m.time + 0.5;
      for (const team of [0, 1]) {
        const ph = phaseOf(m, team);
        if (ph !== 'mittel' && ph !== 'tief') continue;
        const xs = m.players.filter((p) => p.team === team && p.role !== 'gk').map((p) => p.pos.x * attackDir(m, team));
        sum += Math.max(...xs) - Math.min(...xs);
        n++;
      }
    }
    return sum / n;
  } finally {
    TACTIC_CORE.on = keep.on;
    TACTIC_CORE.block.retreat = keep.retreat;
  }
}

describe('Taktik-Kern A1: kompakter Block', () => {
  it('der Block im Mittelfeld- und tiefen Block wird mit dem Schalter deutlich kürzer', () => {
    const off = blockLength(false), on = blockLength(true);
    expect(on).toBeLessThan(off - 6);
  }, 120000);
});
