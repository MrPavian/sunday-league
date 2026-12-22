// Befehl „Kombinieren“ (combos.js COMBO_ORDER, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 16): Doppelpass-Läufe mit dem Befehl erst in
// der gegnerischen Hälfte (ab 10 % der halben Länge) und nur mit Gegner vor dem Passgeber – nicht mehr nach fast jedem Pass.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { COMBO_ORDER } from '../src/sim/combos.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { attackDir, getPlayer } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Gestartete Doppelpässe von Mannschaft 0 (Befehl „Kombinieren“): vor bzw. ab der Zone in der gegnerischen Hälfte.
function starts(on, seed, seconds = 900) {
  const keep = COMBO_ORDER.on;
  COMBO_ORDER.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'route', 'kombi', { by: 'ai' });
    let early = 0, late = 0, prev = null;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      const c = m.combo;
      if (c && c !== prev && c.kind === 'onetwo' && c.team === 0) {
        const a = getPlayer(m, c.runner);
        if (a) (a.pos.x * attackDir(m, 0) < m.pitch.halfLength * 0.1 - 1 ? early++ : late++);
      }
      prev = c;
    }
    return { early, late };
  } finally { COMBO_ORDER.on = keep; }
}

describe('Befehl Kombinieren', () => {
  it('Schalter an, beide Teile an', () => {
    expect(COMBO_ORDER.on).toBe(true);
    expect(COMBO_ORDER.half).toBe(true);
    expect(COMBO_ORDER.beat).toBe(true);
  });

  it('Doppelpässe erst in der gegnerischen Hälfte, dort weiter', () => {
    const off = { early: 0, late: 0 }, on = { early: 0, late: 0 };
    // 9 statt 3 Seeds (Nutzer-OK 2026-12-22, Ermüdung Kurzformat): gemessen ohne Befehl früh 31, mit 0, spät 47.
    for (const seed of [33001, 33002, 33003, 33004, 33005, 33006, 33007, 33008, 33009]) {
      const a = starts(false, seed), b = starts(true, seed);
      off.early += a.early; off.late += a.late; on.early += b.early; on.late += b.late;
    }
    expect(off.early).toBeGreaterThan(20);
    expect(on.early).toBeLessThan(off.early * 0.2);
    expect(on.late).toBeGreaterThan(15);
  }, 540000);
});
