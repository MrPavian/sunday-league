// Gegenspieler aufnehmen (sim/manmark.js MAN_MARK): im eigenen Strafraum, beim Aufbau des Gegners je Spielweise. Nur Großfeld.
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { dist2d } from '../src/core/math.js';
import { MAN_MARK } from '../src/sim/manmark.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { createRng } from '../src/core/rng.js';

const before = MAN_MARK.on;
afterEach(() => { MAN_MARK.on = before; });

const roles = [...systemFormation(11, normalizeTactic(TEAM_PRESETS[0].tactic, 11).system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const newMatch = (venue, seed, styles) => createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false,
  teams: styles?.map((style, k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players,
    tactic: { ...normalizeTactic(TEAM_PRESETS[0].tactic, 11), style } })) });

// Spielt das Spiel und ruft jede volle Sekunde (nur aus dem Spiel heraus) see(m, verteidigende Mannschaft) auf.
function play(m, see) {
  let i = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    if (++i % 60 === 0 && m.phase === 'play' && m.lastTouchTeam != null) see(m, 1 - m.lastTouchTeam);
  }
}

describe('Gegenspieler aufnehmen', () => {
  it('auf kleineren Plätzen und ausgeschaltet gibt es keine Zuordnung', () => {
    MAN_MARK.on = true;
    const small = newMatch('sportplatz', 41);
    for (let i = 0; i < 3600; i++) stepMatch(small, undefined, 1 / 60);
    expect(small.manOf).toBeUndefined();
    MAN_MARK.on = false;
    const off = newMatch('grossfeld', 41);
    for (let i = 0; i < 3600; i++) stepMatch(off, undefined, 1 / 60);
    expect(off.manOf).toBeUndefined();
  }, 120000);

  it('jeder Gegner hat höchstens einen Mann, vorn nur so viele wie die Spielweise vorsieht, bei „Mauern“ keiner', () => {
    MAN_MARK.on = true;
    const seen = { pressing: 0, mauern: 0 };
    play(newMatch('grossfeld', 42, ['pressing', 'mauern']), (m, team) => {
      const style = m.plan[team].style, own = Object.values(m.manOf?.[team] ?? {}), hl = m.pitch.halfLength;
      expect(new Set(own).size).toBe(own.length);
      if (m.ball.pos.x * attackDir(m, team) < hl / 2) return; // Ball klar in der Hälfte des Gegners
      expect(own.length).toBeLessThanOrEqual(MAN_MARK.press.n[style] ?? 0);
      seen[style] += own.length;
    });
    expect(seen.pressing).toBeGreaterThan(20);
    expect(seen.mauern).toBe(0);
  }, 240000);

  it('Angreifer im Strafraum stehen seltener frei (echt haben 38 % keinen Gegner binnen 3 m, bisher 56 %)', () => {
    const free = (on) => {
      MAN_MARK.on = on;
      let n = 0, open = 0;
      for (const seed of [51, 52, 53, 54, 55, 56]) play(newMatch('grossfeld', seed), (m, team) => {
        const s = attackDir(m, team), hl = m.pitch.halfLength;
        if (m.ball.pos.x * s > -hl / 3) return;
        const defs = m.players.filter((p) => p.team === team && p.role !== 'gk');
        for (const o of m.players) {
          if (o.team === team || o.role === 'gk' || o.id === m.ball.lastTouch || hl + o.pos.x * s > 16.5 || Math.abs(o.pos.z) > 20.16) continue;
          n++;
          if (Math.min(...defs.map((p) => dist2d(p.pos, o.pos))) > 3) open++;
        }
      });
      expect(n).toBeGreaterThan(200);
      return open / n;
    };
    const off = free(false), on = free(true);
    expect(on, `mit ${on.toFixed(2)}, ohne ${off.toFixed(2)}`).toBeLessThan(off * 0.85);
  }, 480000);
});
