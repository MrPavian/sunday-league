// seite.mjs <dir> <Platz> <Teil>: Ist eine Seite im Vorteil? 50 Kaderpaare je Teil, jedes Paar spielt A gegen B und B gegen A (gleicher Startwert, beide „ausgewogen“, gleiches System).
// Ausgabe je Paar: [Tore0-Tore1 (A gegen B), Tore0-Tore1 (B gegen A), Tore gesamt]. Startwerte ab 970000 (eigene).
const [dir, platz, teil] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { generateTeam } = await I('sim/generator.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { TEAM_PRESETS } = await I('data/teams.js'), { createRng } = await I('core/rng.js');
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const pitch = PITCHES[platz], format = pitch.format ?? 5, tiers = { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 }, out = [];
for (let i = +teil * 50; i < +teil * 50 + 50; i++) {
  const rng = createRng(970000 + i), slot = [0, 1].map(() => Math.floor(rng.next() * TEAM_PRESETS.length)), sys = normalizeTactic(TEAM_PRESETS[slot[0]].tactic, format).system, roles = [...systemFormation(format, sys).map((f) => f.role), ...(BENCH[format] ?? [])];
  const mk = (k) => ({ ...generateTeam(createRng(980000 + 2 * i + k), TEAM_PRESETS[slot[k]], roles, { tierWeights: tiers }), tactic: { system: sys, style: 'ausgewogen' } });
  const d = [], t = [];
  for (const o of [[0, 1], [1, 0]]) {
    const m = createMatch({ seed: 990000 + i, pitch, human: false, aiCoach: false, duration: matchDuration(pitch), teams: o.map(mk) });
    while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
    d.push(m.score[0] - m.score[1]); t.push(m.score[0] + m.score[1]);
  }
  out.push([...d, (t[0] + t[1]) / 2]);
}
console.log(JSON.stringify(out));
