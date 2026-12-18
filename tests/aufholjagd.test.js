// Aufholjagd über den KI-Trainer (aicoach.js CHASE, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitte 11–13): Liegt eine KI-Mannschaft hinten,
// stellt ihr Trainer je Persönlichkeit um (nur Gruppen ohne Befehl), nimmt es nach dem Ausgleich zurück; dein Team stellt nie selbst um.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { CHASE, PERSONAS, stepAiCoach } from '../src/sim/aicoach.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

function match(seed, human = false) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = systemFormation(format, t0.system).map((f) => f.role);
  const m = createMatch({ seed, pitch, human,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  m.phase = 'play';
  m.coachPersona = ['grossmaul', 'grossmaul'];
  return m;
}

describe('Aufholjagd über den KI-Trainer', () => {
  it('Schalter an, Zeitpunkte und Pläne für jede Persönlichkeit', () => {
    expect(CHASE.on).toBe(true);
    for (const name of Object.keys(PERSONAS)) {
      expect(CHASE.at[name]).toBeGreaterThan(0.4);
      expect(CHASE.at[name]).toBeLessThan(1);
      expect(CHASE.plan[name].length).toBeGreaterThan(0);
    }
  });

  it('zurückliegende KI-Mannschaft stellt um, nach dem Ausgleich zurück – im Budget von 4 Umstellungen', () => {
    let reacted = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const m = match(seed);
      m.coachPersona = ['stratege', 'stratege']; // Plan mit 3 Befehlen: eine Umstellung bleibt für die Rücknahme
      m.score = [0, 1];
      m.time = m.duration * 0.9;
      stepAiCoach(m, 0);
      const set = Object.keys(m.orders?.[0] ?? {});
      if (!set.length) continue;
      reacted++;
      expect(set).toEqual(['press', 'shape', 'risk']);
      m.score = [1, 1];
      stepAiCoach(m, 0);
      expect(m.orders[0].press).toBeUndefined();
      expect((m.decisions ?? []).filter((d) => d.team === 0 && d.by === 'ai').length).toBeLessThanOrEqual(4);
    }
    expect(reacted).toBeGreaterThan(10); // Stratege reagiert meist (react 0,85), nicht immer
  });

  it('nicht vor der Zeit, nicht bei Führung, nie für dein Team', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const early = match(seed);
      early.score = [0, 1];
      early.time = early.duration * 0.2;
      stepAiCoach(early, 0);
      expect(early.orders?.[0]?.press).toBeUndefined();
      const ahead = match(seed);
      ahead.score = [1, 0];
      ahead.time = ahead.duration * 0.9;
      stepAiCoach(ahead, 0);
      expect(ahead.orders?.[0]?.press).toBeUndefined();
      const mine = match(seed, true);
      mine.score = [0, 1];
      mine.time = mine.duration * 0.9;
      stepAiCoach(mine, 0);
      expect(mine.orders?.[0]?.press).toBeUndefined();
    }
  });
});
