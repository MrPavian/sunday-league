// Großer Umbau Flügelspiel (ROADMAP 54, sim/wing.js WING_REBUILD, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 23): Teams mit Spielstil
// „Flügelspiel“ flanken auf dem Großfeld nur mit Abnehmer im Strafraum. Gemessen (200 Paare): Tore 1,34 → 1,64, Schüsse 9,4 → 10,6.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { WING_REBUILD, wingRebuild } from '../src/sim/wing.js';

function crosses(on, seed, seconds = 900) {
  const keep = WING_REBUILD.on;
  WING_REBUILD.on = on;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false, duration: 600, // Spiel wie vor 2 × 4 min (Nutzer-OK 2026-12-22)
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: k === 0 ? 'fluegel' : 'ausgewogen' } })) });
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
  } finally { WING_REBUILD.on = keep; }
}

describe('Flügelspiel-Umbau', () => {
  it('Schalter an, nur „Flanke mit Abnehmer“; Nachrücken des 8ers aus (ohne gesicherte Wirkung)', () => {
    expect(WING_REBUILD.on).toBe(true);
    expect(WING_REBUILD.wait).toBe(true);
    expect(WING_REBUILD.run).toBe(false);
  });

  it('gilt ab 9 gegen 9: Großfeld und Sportplatz, nicht auf den kleinen Plätzen', () => {
    expect(Object.values(PITCHES).filter((pitch) => wingRebuild({ pitch })).map((p) => p.id).sort()).toEqual(['grossfeld', 'sportplatz']);
  });

  it('Flügelteam: kaum noch Flanken ins leere Zentrum, geflankt wird weiter', () => {
    const off = { all: 0, empty: 0 }, on = { all: 0, empty: 0 };
    // 20 Seeds (Nutzer-OK 2026-12-25, ruhigerer Aufbau: weniger Flanken ins leere Zentrum schon ohne Schalter): gemessen leer 31 → 10,
    // Flanken mit Schalter 125. Mindestens 70 statt 100 Flanken (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 48 Spiele 4,9 je Spiel, ohne 5,3 ± 0,5.
    for (const seed of [54001, 54002, 54003, 54004, 54005, 54006, 54007, 54008, 54009, 54010, 54011, 54012, 54013, 54014, 54015, 54016, 54017, 54018, 54019, 54020]) {
      const a = crosses(false, seed), b = crosses(true, seed);
      off.all += a.all; off.empty += a.empty; on.all += b.all; on.empty += b.empty;
    }
    expect(off.empty).toBeGreaterThan(18);
    expect(on.empty).toBeLessThan(off.empty * 0.5);
    expect(on.all).toBeGreaterThan(70);
  }, 720000);
});
