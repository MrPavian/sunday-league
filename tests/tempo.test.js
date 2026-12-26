// Befehl „Tempo raus“ (philosophy.js TEMPO_ORDER, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 17): nicht mehr seltener abspielen
// (keepRate), sondern ruhig aufbauen mit den Werkzeugen von „Sicher“ (calm) – mehr Pässe je Ballbesitz.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { TEMPO_ORDER } from '../src/sim/philosophy.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Pässe und Ballbesitzphasen von Mannschaft 0 mit „Tempo raus“ in den ersten `seconds` Sekunden.
function passesPerPoss(on, seed, seconds = 900) {
  const keep = TEMPO_ORDER.on;
  TEMPO_ORDER.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'tempo', 'ruhig', { by: 'ai' });
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
    }
    const ps = m.log.poss.filter((p) => p.team === 0);
    return { passes: ps.reduce((s, p) => s + p.passes, 0), n: ps.length };
  } finally { TEMPO_ORDER.on = keep; }
}

describe('Befehl Tempo raus', () => {
  it('Schalter an, beide Teile an', () => {
    expect(TEMPO_ORDER.on).toBe(true);
    expect(TEMPO_ORDER.keepRate).toBe(true);
    expect(TEMPO_ORDER.calm).toBe(true);
  });

  it('mehr Pässe je Ballbesitz', () => {
    const off = { passes: 0, n: 0 }, on = { passes: 0, n: 0 };
    // 6 statt 4 Spiele (Nutzerfreigabe 2026-12-24): seit 2 × 4 statt 2 × 5 min hat ein Spiel weniger Ballbesitze (4 Spiele: 145).
    // 12 statt 6 Spiele (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 40 Spiele +24 % wie vorher; mit 6 Spielen schlug der Test in 9 % der Fälle
    // grundlos an, mit 12 in 2 %.
    for (const seed of [34001, 34002, 34003, 34004, 34005, 34006, 34007, 34008, 34009, 34010, 34011, 34012]) {
      const a = passesPerPoss(false, seed), b = passesPerPoss(true, seed);
      off.passes += a.passes; off.n += a.n; on.passes += b.passes; on.n += b.n;
    }
    expect(off.n).toBeGreaterThan(150);
    expect(on.passes / on.n).toBeGreaterThan((off.passes / off.n) * 1.1);
  }, 480000);
});
