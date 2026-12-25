// knapp.mjs <dir> <tempo|aussen> <Startwert>: Nachprüfung der Tests temporein und wideroute mit mehr Startwerten (gleicher Aufbau wie dort).
// Zeile: Test, Startwert, tempo: Steilpässe ohne/mit Schalter | aussen: Flanken/ins Leere ohne, Flanken/ins Leere mit Schalter
const [dir, test, s0] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`), seed = +s0;
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { setOrder } = await I('sim/plan.js'), { TEMPO_UP } = await I('sim/philosophy.js'), { WIDE_ROUTE } = await I('sim/ai/support.js'), { attackDir } = await I('sim/players.js');
const pitch = PITCHES.grossfeld, t0 = normalizeTactic(TEAM_PRESETS[0].tactic, pitch.format), roles = systemFormation(pitch.format, t0.system).map((f) => f.role);
function run(on) {
  (test === 'tempo' ? TEMPO_UP : WIDE_ROUTE).on = on;
  const m = createMatch({ seed, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  setOrder(m, 0, ...(test === 'tempo' ? ['tempo', 'schnell'] : ['route', 'aussen']), { by: 'ai' });
  const bx = m.pitch.penaltyBox; let all = 0, empty = 0;
  while (m.phase !== 'ended' && m.time < 900) {
    stepMatch(m, undefined, 1 / 60);
    if (test === 'aussen') for (const e of m.events) {
      if (e.type !== 'pass' || !e.cross) continue;
      const q = m.players.find((x) => x.id === e.playerId); if (q?.team !== 0) continue;
      all++; const s = attackDir(m, 0);
      if (!m.players.some((o) => o.team === 0 && o !== q && o.role !== 'gk' && Math.abs(o.pos.x - s * m.pitch.halfLength) < bx.depth && Math.abs(o.pos.z) < bx.halfWidth)) empty++;
    }
    m.events.length = 0;
  }
  return test === 'tempo' ? [m.log.passes.filter((p) => p.team === 0 && p.through && p.lofted !== 'cross').length] : [all, empty];
}
console.log(test, seed, ...run(false), ...run(true));
