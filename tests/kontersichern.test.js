// Befehl „Konter absichern“ (restdef.js GUARD_ORDER, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 18): Bei eigenem Ballbesitz stellt die
// Restverteidigung mit dem Befehl extra Verteidiger mehr zu (sonst zwei) – nur für die Mannschaft mit dem Befehl.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { GUARD_ORDER, REST, restSpot } from '../src/sim/restdef.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Zusteller je Mannschaft im ersten Moment eigenen Ballbesitzes im laufenden Spiel (Mannschaft 0 mit „Konter absichern“).
function guards(on, team) {
  const keep = GUARD_ORDER.on;
  GUARD_ORDER.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(35001 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed: 35001, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'guard', 'konter', { by: 'ai' });
    for (let i = 0; i < 60 * 600; i++) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      if (m.time > 5 && m.phase === 'play' && !(m.setPiece && !m.setPiece.taken) && m.lastTouchTeam === team) {
        return m.players.filter((p) => p.team === team && restSpot(m, p)).length;
      }
    }
    return -1;
  } finally { GUARD_ORDER.on = keep; }
}

describe('Befehl Konter absichern', () => {
  it('Schalter an, ein Verteidiger mehr', () => {
    expect(GUARD_ORDER.on).toBe(true);
    expect(GUARD_ORDER.extra).toBe(1);
    expect(REST.on).toBe(true);
  });

  it('mit dem Befehl sichern mehr Verteidiger ab, beim Gegner bleibt es', () => {
    expect(guards(false, 0)).toBe(REST.n);
    expect(guards(true, 0)).toBe(REST.n + GUARD_ORDER.extra);
    expect(guards(true, 1)).toBe(REST.n);
  }, 120000);
});
