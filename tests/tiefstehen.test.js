// Befehl „Tief stehen“ (philosophy.js DEEP_SAFE, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 19): Nach dem Ballgewinn spielt die Mannschaft
// mit dem Befehl sicher heraus (Werkzeuge von „Sicher“: keep, offer, safe) – nur sie, nicht der Gegner.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { DEEP_SAFE, philKeep, philOn } from '../src/sim/philosophy.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Pässe von Mannschaft 0 (ohne Flanken) in den ersten `seconds` Sekunden, Befehl „Tief stehen“ das ganze Spiel.
function passes(on, seed, seconds = 900) {
  const keep = DEEP_SAFE.on;
  DEEP_SAFE.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'press', 'tief', { by: 'ai' });
    let n = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) if (e.type === 'pass' && !e.cross && m.players.find((q) => q.id === e.playerId)?.team === 0) n++;
      m.events.length = 0;
    }
    return n;
  } finally { DEEP_SAFE.on = keep; }
}

describe('Befehl Tief stehen', () => {
  it('Schalter an, gilt nur für die Mannschaft mit dem Befehl', () => {
    expect(DEEP_SAFE.on).toBe(true);
    const m = { plan: [{ style: 'ausgewogen' }, { style: 'ausgewogen' }], orders: [{ press: 'tief' }, { press: 'hoch' }] };
    expect(philKeep(m, 0)).toBe(true);
    expect(philOn(m, 0, 'safe')).toBe(true);
    expect(philKeep(m, 1)).toBe(false);
    expect(philOn(m, 1, 'safe')).toBe(false);
  });

  it('mit dem Befehl spielt die Mannschaft sicher heraus (mehr Pässe)', () => {
    let off = 0, on = 0;
    // 9 statt 3 Seeds, Schwelle +15 → +10 % (Nutzer-OK 2026-12-22, Ermüdung Kurzformat): gemessen 764 → 873 Pässe (+14 %).
    // 14 statt 9 Spiele, Schwelle +10 → +7 % (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 40 Spiele +14 %, vorher +16 %; mit 9 Spielen und
    // +10 % schlug der Test in 19 % der Fälle grundlos an, jetzt in 4 %.
    // 24 statt 14 Spiele, Schwelle bleibt, Mindestzahl wächst mit (450 → 770) (Nutzer-OK 2026-12-26, Ecken cornerset.js): 48 Spiele +12 %, mit alter
    // Ecke +14 %, kein gesicherter Unterschied; grundlos an schlug der Test in 10 %, jetzt in 5 %.
    for (let seed = 36001; seed <= 36024; seed++) { off += passes(false, seed); on += passes(true, seed); }
    expect(off).toBeGreaterThan(770);
    expect(on).toBeGreaterThan(off * 1.07);
  }, 1440000);
});
