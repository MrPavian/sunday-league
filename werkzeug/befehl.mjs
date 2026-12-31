// befehl.mjs <dir> <Startwert>: Wirkung der Trainerbefehle auf dem Großfeld. Zeile: Startwert, eigene Pässe ohne / mit „Sicher“, Zahl der Pressing-Hinweise
const [dir, s0] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`), seed = +s0;
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { setOrder } = await I('sim/plan.js'), { createOrderFeedback, feedOrderFeedback } = await I('sim/orderfeedback.js');
const pitch = PITCHES.grossfeld, t0 = normalizeTactic(TEAM_PRESETS[0].tactic, pitch.format), roles = systemFormation(pitch.format, t0.system).map((f) => f.role);
function run(order) {
  const m = createMatch({ seed, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  if (order) setOrder(m, 0, ...order.split(':'), { by: 'ai' });
  const fb = createOrderFeedback(m, 0); let n = 0, tips = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (/Pressing/.test(feedOrderFeedback(fb, m.events) ?? '')) tips++;
    for (const e of m.events) if (e.type === 'pass' && !e.cross && m.players.find((q) => q.id === e.playerId)?.team === 0) n++;
    m.events.length = 0;
  }
  return [n, tips];
}
console.log(seed, run(null)[0], run('risk:sicher')[0], run('press:hoch')[1]);
