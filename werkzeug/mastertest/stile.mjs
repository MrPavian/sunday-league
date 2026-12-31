// stile.mjs <dir> <Platz> <Runde>: jede Spielweise gegen jede, beide Seiten, gleiche zwei Kader (Stärke „stark“ aus match-audit). Eine Runde = 42 Spiele.
// Ausgabe: je Spiel [Stil0, Stil1, Tore0, Tore1]. Startwerte ab 910000 (eigene, nirgends sonst benutzt).
const [dir, platz, runde] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { generateTeam } = await I('sim/generator.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { TEAM_PRESETS } = await I('data/teams.js'), { createRng } = await I('core/rng.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const pitch = PITCHES[platz], format = pitch.format ?? 5, tiers = { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 }, r = +runde, out = [];
const rng = createRng(910000 + r), slot = [0, 1].map(() => Math.floor(rng.next() * TEAM_PRESETS.length)), plan = normalizeTactic(TEAM_PRESETS[slot[0]].tactic, format);
const roles = [...systemFormation(format, plan.system).map((f) => f.role), ...(BENCH[format] ?? [])];
for (const a of ST) for (const b of ST) {
  if (a === b) continue;
  const teams = [a, b].map((style, k) => ({ ...generateTeam(createRng(920000 + 2 * r + k), TEAM_PRESETS[slot[k]], roles, { tierWeights: tiers }), tactic: { system: plan.system, style } }));
  const m = createMatch({ seed: 930000 + r, pitch, human: false, aiCoach: false, duration: matchDuration(pitch), teams });
  if (m.plan[0].style !== a || m.plan[1].style !== b) throw new Error(`Spielweise nicht übernommen: ${m.plan[0].style}/${m.plan[1].style}`);
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  out.push([a, b, m.score[0], m.score[1]]);
}
console.log(JSON.stringify(out));
