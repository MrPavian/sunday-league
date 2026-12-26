// Befehl „Sicher“ / „Ball halten“ (philosophy.js SAFE_ORDER, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 14): Die Mannschaft mit dem
// Befehl bekommt die Werkzeuge des Kurzpass-Stils (keep, offer, safe) – nur sie, nicht der Gegner.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { philKeep, philOn, SAFE_ORDER } from '../src/sim/philosophy.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

// Pässe von Mannschaft 0 (ohne Flanken) in den ersten `seconds` Sekunden, Befehl „Sicher“ das ganze Spiel.
function passes(on, seed, seconds = 900) {
  const keep = SAFE_ORDER.on;
  SAFE_ORDER.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    setOrder(m, 0, 'risk', 'sicher', { by: 'ai' });
    let n = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) if (e.type === 'pass' && !e.cross && m.players.find((q) => q.id === e.playerId)?.team === 0) n++;
      m.events.length = 0;
    }
    return n;
  } finally { SAFE_ORDER.on = keep; }
}

describe('Befehl Sicher / Ball halten', () => {
  it('Schalter an, alle Teile an, beide Befehle', () => {
    expect(SAFE_ORDER.on).toBe(true);
    expect(SAFE_ORDER.keep && SAFE_ORDER.offer && SAFE_ORDER.safe).toBe(true);
    expect(SAFE_ORDER.orders).toEqual(['risk:sicher', 'build:halten']);
  });

  it('gilt nur für die Mannschaft mit dem Befehl', () => {
    for (const [g, v] of [['risk', 'sicher'], ['build', 'halten']]) {
      const m = { plan: [{ style: 'ausgewogen' }, { style: 'ausgewogen' }], orders: [{ [g]: v }, {}] };
      expect(philKeep(m, 0)).toBe(true);
      expect(philOn(m, 0, 'offer')).toBe(true);
      expect(philOn(m, 0, 'safe')).toBe(true);
      expect(philKeep(m, 1)).toBe(false);
      expect(philOn(m, 1, 'safe')).toBe(false);
    }
    const m = { plan: [{ style: 'ausgewogen' }, { style: 'ausgewogen' }], orders: [{ risk: 'aggressiv' }, {}] };
    expect(philOn(m, 0, 'safe')).toBe(false);
  });

  it('mit dem Befehl spielt die Mannschaft mehr Pässe', () => {
    // 10 Spiele: Gemessen +21 % (48 Spiele). Mit 3 Spielen und Schwelle 1,15 schlug der Test in 28 % der Fälle grundlos an,
    // mit 10 Spielen und 1,10 in 2 % – und ein wirkungsloser Befehl rutscht in 1,6 statt 4,4 % durch.
    // 14 statt 10 Spiele, Schwelle +10 → +7 % (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 48 Spiele +16 %, ohne Körperkontakt +12 %; grundlos an
    // schlug der Test zuletzt in 13 %, jetzt in 2 %, wirkungslos rutscht in 4 % durch.
    // 24 statt 14 Spiele, Schwelle bleibt, Mindestzahl wächst mit (500 → 860) (Nutzer-OK 2026-12-26, Ecken cornerset.js): 96 Spiele +12 %, mit alter
    // Ecke +14 %, kein gesicherter Unterschied; grundlos an schlug der Test in 11 %, jetzt in 5 %, wirkungslos rutscht in 2,5 % durch.
    let off = 0, on = 0;
    for (let seed = 31001; seed <= 31024; seed++) { off += passes(false, seed); on += passes(true, seed); }
    expect(off).toBeGreaterThan(860);
    expect(on).toBeGreaterThan(off * 1.07);
  }, 1200000);
});
