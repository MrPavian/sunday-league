// Taktik-Kern (ROADMAP 63, src/sim/tacticcore.js TACTIC_CORE, docs/TAKTIK-KERN-05-KERN.md): Teil A1 + retreat – im geordneten Block
// arbeiten die Stürmer mit, der Block wird kürzer. Gemessen (200 Spiele je Spielweise): Mittelfeldblock 40,6 → 25,9 m.
// Teil C4 stay (Abschnitt 10): nach dem Ballverlust geht das Mittelfeld zuerst zum Ball.
// Schalter aus: Spiel unverändert (scripts/fis-hash.mjs bitgleich).
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { phaseOf } from '../src/sim/phases.js';
import { attackDir } from '../src/sim/players.js';
import { TACTIC_CORE, coreHold } from '../src/sim/tacticcore.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

function blockLength(on, seed = 4300, seconds = 400) {
  const keep = { on: TACTIC_CORE.on, retreat: TACTIC_CORE.block.retreat };
  TACTIC_CORE.on = on;
  TACTIC_CORE.block.retreat = true;
  try {
    const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
    const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
    const roles = systemFormation(format, t0.system).map((f) => f.role);
    const kader = (k) => generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players;
    const m = createMatch({ seed, pitch, human: false, aiCoach: false,
      teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t0.system, style: 'ausgewogen' } })) });
    let sum = 0, n = 0, next = 0;
    while (m.phase !== 'ended' && m.time < seconds) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      if (m.time < next) continue;
      next = m.time + 0.5;
      for (const team of [0, 1]) {
        const ph = phaseOf(m, team);
        if (ph !== 'mittel' && ph !== 'tief') continue;
        const xs = m.players.filter((p) => p.team === team && p.role !== 'gk').map((p) => p.pos.x * attackDir(m, team));
        sum += Math.max(...xs) - Math.min(...xs);
        n++;
      }
    }
    return sum / n;
  } finally {
    TACTIC_CORE.on = keep.on;
    TACTIC_CORE.block.retreat = keep.retreat;
  }
}

// Anteil der Momente kurz nach dem Ballverlust (Phase umschaltenGegen, Ball nicht vor dem eigenen Tor), in denen ein Verteidiger zum Ball geht.
function defenderChases(on, seeds) {
  const keep = { on: TACTIC_CORE.on, stay: TACTIC_CORE.stay.on };
  TACTIC_CORE.on = true;
  TACTIC_CORE.stay.on = on;
  try {
    const pitch = PITCHES.grossfeld;
    let def = 0, n = 0;
    for (const seed of seeds) {
      const m = createMatch({ seed, pitch, human: false, aiCoach: false });
      let next = 0;
      while (m.phase !== 'ended' && m.time < 400) {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        if (m.time < next) continue;
        next = m.time + 0.25;
        for (const team of [0, 1]) {
          if (phaseOf(m, team) !== 'umschaltenGegen' || m.ball.pos.x * attackDir(m, team) < -pitch.halfLength * 0.45) continue;
          const c = m.chasers[team] && m.players.find((p) => p.id === m.chasers[team]);
          if (!c) continue;
          n++;
          if (c.role === 'def') def++;
        }
      }
    }
    return def / n;
  } finally {
    TACTIC_CORE.on = keep.on;
    TACTIC_CORE.stay.on = keep.stay;
  }
}

describe('Taktik-Kern C4: Kette bleibt nach Ballverlust zusammen', () => {
  it('kurz nach dem Ballverlust geht seltener ein Verteidiger zum Ball', () => {
    const off = defenderChases(false, [4400, 4401]), on = defenderChases(true, [4400, 4401]);
    expect(on).toBeLessThan(off * 0.6);
  }, 240000);
});

describe('Taktik-Kern A1: kompakter Block', () => {
  it('der Block im Mittelfeld- und tiefen Block wird mit dem Schalter deutlich kürzer', () => {
    const off = blockLength(false), on = blockLength(true);
    expect(on).toBeLessThan(off - 6);
  }, 120000);
});

describe('Taktik-Kern A2: Nachsetzen und Fallenlassen je Spielweise', () => {
  // Gegner (Mannschaft 1) hat den Ball seit t Sekunden nach einem Ballgewinn; Ball bei x · halbe Länge aus Sicht von Mannschaft 0.
  const holds = (style, t, x, { on = true, z = 0 } = {}) => {
    const keep = TACTIC_CORE.press.on;
    TACTIC_CORE.press.on = on;
    try {
      const pitch = PITCHES.grossfeld, m = { phase: 'play', time: 100, half: 1, pitch, players: [], plan: [{ style }, { style: 'ausgewogen' }],
        log: { cur: { team: 1, start: 100 - t, how: 'win' }, passes: [] }, ball: { pos: { x: 0, y: 0, z: 0 }, lastTouch: null } };
      const s = attackDir(m, 0);
      m.ball.pos.x = x * pitch.halfLength * s;
      return coreHold(m, 0, { team: 1, pos: { x: m.ball.pos.x, z: z * pitch.halfWidth }, facing: { x: -s, z: 0 } });
    } finally {
      TACTIC_CORE.press.on = keep;
    }
  };

  it('Mauern stellt sofort, Ausgewogen nach 3 s, Pressing gar nicht', () => {
    expect(holds('mauern', 0.5, 0.2)).toBe(true);
    expect(holds('ausgewogen', 2, 0.2)).toBe(false);
    expect(holds('ausgewogen', 3.5, 0.2)).toBe(true);
    expect(holds('pressing', 5, 0.2)).toBe(false);
    expect(holds('pressing', 9, 0.2)).toBe(false);
  });

  it('hinter der eigenen Linie, an der Seitenlinie und ohne Schalter wird angegriffen', () => {
    expect(holds('mauern', 9, -0.5)).toBe(false);
    expect(holds('konter', 9, -0.2)).toBe(true);
    expect(holds('ausgewogen', 9, -0.2)).toBe(false);
    expect(holds('mauern', 9, 0.2, { z: 0.9 })).toBe(false);
    expect(holds('mauern', 9, 0.2, { on: false })).toBe(false);
  });
});
