// Taktik sichtbar (sim/orderfeedback.js, ROADMAP Punkt 49): Greift ein eigener Befehl, kommt ein kurzer Hinweis.
// Liest nur – das Spiel läuft mit und ohne Hinweise gleich.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { createOrderFeedback, feedOrderFeedback } from '../src/sim/orderfeedback.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

function run(seed, order, withFeedback) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = systemFormation(format, t0.system).map((f) => f.role);
  const m = createMatch({ seed, pitch, human: false, aiCoach: false,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  if (order) setOrder(m, 0, ...order.split(':'), { by: 'ai' });
  const fb = withFeedback ? createOrderFeedback(m, 0) : null;
  const tips = [];
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    const t = fb && feedOrderFeedback(fb, m.events);
    if (t) tips.push({ t: m.time, text: t });
    m.events.length = 0;
  }
  return { tips, score: m.score.join(':'), passes: m.log.passes.length, x: m.ball.pos.x, duration: m.duration };
}

describe('Taktik sichtbar', () => {
  it('Hoch pressen: Hinweis auf Ballgewinne vorn, mit Abstand; das Spiel bleibt gleich', () => {
    const a = run(1, 'press:hoch', true), b = run(1, 'press:hoch', false);
    expect([a.score, a.passes, a.x]).toEqual([b.score, b.passes, b.x]);
    // Ballgewinne vorn gibt es nicht in jedem Spiel (gemessen in 45 von 48): Der Hinweis kommt in mindestens 2 von 3 Spielen.
    const all = [a, run(2, 'press:hoch', true), run(3, 'press:hoch', true)];
    expect(all.filter((r) => r.tips.some((x) => /Pressing/.test(x.text))).length).toBeGreaterThanOrEqual(2);
    for (const r of all) for (let i = 1; i < r.tips.length; i++) expect(r.tips[i].t - r.tips[i - 1].t).toBeGreaterThanOrEqual(r.duration * 0.05 - 1e-9);
  }, 240000);

  it('ohne Befehl kein Hinweis', () => {
    expect(run(2, null, true).tips).toEqual([]);
  }, 120000);
});
