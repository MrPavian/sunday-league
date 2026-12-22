import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES, STAMINA_FIT } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Nacheichung des Kraftverbrauchs (pitch.js STAMINA_FIT): seit 2026-12-22 Kurzformat-Ziel −20 % schneller Läufe (Nutzerentscheid,
// Realism Spec 2.0), vorher 35–45 % (Mohr 2003, 90-Minuten-Spiel). Untergrenze 0,5 → 0,4 mit den neuen Faktoren (Nutzer-OK 2026-12-22).
function meanStamina(on, seconds = 600) {
  const keep = STAMINA_FIT.on;
  STAMINA_FIT.on = on;
  try {
    const pitch = PITCHES.rasenplatz, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = () => generateTeam(createRng(3001), TEAM_PRESETS[0], roles).players;
    const m = createMatch({ seed: 21001, pitch, human: false, aiCoach: false,
      teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } },
        { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
    while (m.phase !== 'ended' && m.time < seconds) { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
    const field = m.players.filter((p) => p.role !== 'gk');
    return field.reduce((s, p) => s + p.stamina, 0) / field.length;
  } finally { STAMINA_FIT.on = keep; }
}

describe('Kraftverlauf nachgeeicht (STAMINA_FIT)', () => {
  it('ist an und senkt den Verbrauch auf jedem Platz', () => {
    expect(STAMINA_FIT.on).toBe(true);
    for (const id of Object.keys(PITCHES)) {
      const k = STAMINA_FIT.k[PITCHES[id].base ?? id];
      expect(k, id).toBeGreaterThan(0.4);
      expect(k, id).toBeLessThan(1);
    }
  });

  it('Feldspieler haben mit Nacheichung nach 10 Minuten mehr Kraft', () => {
    const off = meanStamina(false), on = meanStamina(true);
    expect(on).toBeGreaterThan(off);
  });
});
