// #19 Angriffsordnung (ai/decide.js CATCH_UP, CARRY_WAIT; ai/team.js PUSH_AHEAD; docs/FIS-2.0-45-ANGRIFF-2.md).
// CATCH_UP, CARRY_WAIT, HOLD_WAIT (ai/decide.js) und BLOCK_UP (ai/team.js) gemessen ohne Nutzen, aus; PUSH_AHEAD (vorausschauend nachrücken) an.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { CARRY_WAIT, CATCH_UP, HOLD_WAIT } from '../src/sim/ai/decide.js';
import { BLOCK_UP, PUSH_AHEAD } from '../src/sim/ai/team.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Mittlerer Abstand der Mittelfeldspieler hinter dem Ball, während ein Mitspieler den Ball in der gegnerischen Hälfte führt.
function midLag(on, seconds = 900, seed = 21002, ks = 3002) {
  const keep = PUSH_AHEAD.on;
  PUSH_AHEAD.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = () => generateTeam(createRng(ks), TEAM_PRESETS[0], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } },
        { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
    let sum = 0, n = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60); m.events.length = 0;
      if (m.phase !== 'play' || m.ball.lastAction !== 'dribble') continue;
      const c = m.players.find((q) => q.id === m.ball.lastTouch);
      if (!c) continue;
      const s = attackDir(m, c.team);
      if (m.ball.pos.x * s < 0) continue;
      for (const q of m.players) if (q.team === c.team && q.role === 'mid' && q !== c) { sum += (m.ball.pos.x - q.pos.x) * s; n++; }
    }
    return sum / n;
  } finally { PUSH_AHEAD.on = keep; }
}

describe('Nachrücken im Ballbesitz', () => {
  it('Schalter: CATCH_UP, CARRY_WAIT, HOLD_WAIT und BLOCK_UP aus, PUSH_AHEAD an', () => {
    expect(CATCH_UP.on).toBe(false);
    expect(CARRY_WAIT.on).toBe(false);
    expect(HOLD_WAIT.on).toBe(false);
    expect(BLOCK_UP.on).toBe(false);
    expect(PUSH_AHEAD.on).toBe(true);
  });

  it('vorausschauend: Mittelfeld steht beim Führen in der gegnerischen Hälfte näher am Ball', () => {
    // 6 Seeds statt 1 (Nutzer-OK 2026-12-22, Ermüdung Kurzformat): Seed 21002 allein kippte (7,76 / 8,38 m); über 6 Seeds
    // gemessen Mittel 9,3 → 7,0 m, näher in 5 von 6 Spielen.
    // 12 Seeds statt 6, Bedingung bleibt (Nutzer-OK 2026-12-27, Deckung manmark.js): 48 Spiele −1,3 ± 0,2 m, mit alter Deckung −1,7 ± 0,2,
    // Unterschied nicht gesichert (0,35 ± 0,27); die ersten 6 Seeds kippten um 0,14 m in der Summe.
    let off = 0, on = 0;
    for (let k = 0; k < 12; k++) { off += midLag(false, 900, 21002 + k, 3002 + k); on += midLag(true, 900, 21002 + k, 3002 + k); }
    expect(on).toBeLessThan(off);
    // Zeitgrenze 60 s statt 20 s (Nutzerentscheid 2026-12-19): lokal ~9 s, auf einer langsamen GitHub-Maschine 26 s;
    // mit 6 Seeds × 6 (Nutzer-OK 2026-12-22), mit 12 Seeds × 12 (Nutzer-OK 2026-12-27).
  }, 720000);
});
