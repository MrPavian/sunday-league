// Befehl „Über außen“ (ai/support.js WIDE_ROUTE, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 15): Stürmer bleiben zentral (fwdBox), und bei
// viel Flügelspiel wird nur mit Abnehmer im Strafraum geflankt (wait, ai/decide.js crossTarget).
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { WIDE_ROUTE } from '../src/sim/ai/support.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Flanken von Mannschaft 0 mit Befehl „Über außen“: alle und solche ohne Mitspieler im Strafraum.
function crosses(on, seed, seconds = 900) {
  const keep = WIDE_ROUTE.on;
  WIDE_ROUTE.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'route', 'aussen', { by: 'ai' });
    const bx = m.pitch.penaltyBox;
    let all = 0, empty = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) {
        if (e.type !== 'pass' || !e.cross) continue;
        const q = m.players.find((x) => x.id === e.playerId);
        if (q?.team !== 0) continue;
        all++;
        const s = attackDir(m, 0);
        if (!m.players.some((o) => o.team === 0 && o !== q && o.role !== 'gk' && Math.abs(o.pos.x - s * m.pitch.halfLength) < bx.depth && Math.abs(o.pos.z) < bx.halfWidth)) empty++;
      }
      m.events.length = 0;
    }
    return { all, empty };
  } finally { WIDE_ROUTE.on = keep; }
}

describe('Über außen', () => {
  it('Schalter an, beide Teile an', () => {
    expect(WIDE_ROUTE.on).toBe(true);
    expect(WIDE_ROUTE.fwdBox).toBe(true);
    expect(WIDE_ROUTE.wait).toBe(true);
  });

  it('kaum noch Flanken ins leere Zentrum, geflankt wird weiter', () => {
    const off = { all: 0, empty: 0 }, on = { all: 0, empty: 0 };
    // 48 Seeds und Schwelle 0,6 statt 24 und 0,5 (Nutzerentscheid 2026-12-26): je Spiel nur 0,7 Flanken ins Leere, gemessen mit 96 Seeds
    // Verhältnis 0,41 ± 0,09; ein wirkungsloser Befehl fiele damit in 98 % der Fälle auf (vorher 97).
    for (let seed = 33000; seed < 33048; seed++) {
      const a = crosses(false, seed), b = crosses(true, seed);
      off.all += a.all; off.empty += a.empty; on.all += b.all; on.empty += b.empty;
    }
    expect(off.empty).toBeGreaterThan(6);
    expect(on.empty).toBeLessThan(off.empty * 0.6);
    expect(on.all).toBeGreaterThan(20);
  }, 1440000);
});
