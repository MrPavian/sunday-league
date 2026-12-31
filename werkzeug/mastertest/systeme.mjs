// systeme.mjs <dir> <Platz> <Runde>: jedes System gegen jedes, beide Seiten, Spielweise „ausgewogen“; je Verein ein Kader je System (gleicher Startwert).
// Ausgabe: je Spiel [System0, System1, Tore0, Tore1]. Eigene Startwerte ab 1010000.
const [dir, platz, runde] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { generateTeam } = await I('sim/generator.js'), { systemFormation, systemsFor } = await I('sim/tactics.js'), { TEAM_PRESETS } = await I('data/teams.js'), { createRng } = await I('core/rng.js');
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const pitch = PITCHES[platz], format = pitch.format ?? 5, tiers = { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 }, r = +runde, out = [];
const rng = createRng(1010000 + r), slot = [0, 1].map(() => Math.floor(rng.next() * TEAM_PRESETS.length));
const ST = Object.keys(systemsFor(format));
for (const a of ST) for (const b of ST) {
  if (a === b) continue;
  const teams = [a, b].map((system, k) => ({ ...generateTeam(createRng(1020000 + 2 * r + k), TEAM_PRESETS[slot[k]], [...systemFormation(format, system).map((f) => f.role), ...(BENCH[format] ?? [])], { tierWeights: tiers }), tactic: { system, style: 'ausgewogen' } }));
  const m = createMatch({ seed: 1030000 + r, pitch, human: false, aiCoach: false, duration: matchDuration(pitch), teams });
  
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  out.push([a, b, m.score[0], m.score[1]]);
}
console.log(JSON.stringify(out));
