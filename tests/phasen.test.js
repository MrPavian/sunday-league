// Phasen-Erkennung (Taktik-Kern Schritt 3, src/sim/phases.js, docs/TAKTIK-KERN-04-PHASEN.md): liest nur, verändert das Spiel nicht;
// beide Mannschaften sehen dieselbe Lage spiegelbildlich; alle Phasen kommen vor.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { phaseOf, PHASES_WITH, PHASES_WITHOUT } from '../src/sim/phases.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

const PAIR = { aufbau: 'hoch', vorwaerts: 'mittel', letztes: 'tief', umschalten: 'umschaltenGegen', schnell: 'schnellGegen' };

function play(watch, seed = 4100, seconds = 400) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = systemFormation(format, t0.system).map((f) => f.role);
  const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
  const m = createMatch({ seed, pitch, human: false, aiCoach: false,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
  const seen = new Set();
  let mismatch = 0, next = 0;
  while (m.phase !== 'ended' && m.time < seconds) {
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    if (!watch || m.time < next) continue;
    next = m.time + 0.25;
    const a = phaseOf(m, 0), b = phaseOf(m, 1);
    if (a == null || b == null) {
      if (a !== b) mismatch++;
      continue;
    }
    seen.add(a).add(b);
    if (PAIR[a] !== b && PAIR[b] !== a) mismatch++;
  }
  return { seen, mismatch, state: JSON.stringify([m.time, m.score, m.ball.pos, m.players.map((p) => [p.pos.x, p.pos.z])]) };
}

describe('Phasen-Erkennung', () => {
  it('verändert das Spiel nicht, spiegelt beide Mannschaften und kennt alle Phasen', () => {
    const on = play(true), off = play(false);
    expect(on.state).toBe(off.state);
    expect(on.mismatch).toBe(0);
    for (const p of [...PHASES_WITH, ...PHASES_WITHOUT]) expect(on.seen.has(p), p).toBe(true);
  }, 120000);
});
