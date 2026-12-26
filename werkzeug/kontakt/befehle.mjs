// befehle.mjs <dir> <out> <Teil> <n>: Wirkung von „Tempo raus“, „Tief stehen“ und Flügel-Umbau mit und ohne CONTACT (gleiche Zählung wie die Tests, neue Startwerte)
import fs from 'node:fs'; import path from 'node:path'; const [dir, out, part, n] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { TEMPO_ORDER, DEEP_SAFE } = await I('sim/philosophy.js'), { PITCHES } = await I('sim/pitch.js'), { setOrder } = await I('sim/plan.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { CONTACT } = await I('sim/contact.js');
const pitch = PITCHES.grossfeld, t0 = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = systemFormation(11, t0.system).map((f) => f.role), R = [];
for (let i = +part; i < +n; i += 4) for (const c of [false, true]) for (const [art, sw, key, val] of [['tempo', TEMPO_ORDER, 'tempo', 'ruhig'], ['tief', DEEP_SAFE, 'press', 'tief']]) for (const on of [false, true]) {
  CONTACT.on = c; const keep = sw.on; sw.on = on; const seed = 71000 + i, m = createMatch({ seed, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  setOrder(m, 0, key, val, { by: 'ai' }); let ps = 0; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'pass' && !e.cross && m.players.find((q) => q.id === e.playerId)?.team === 0) ps++; m.events.length = 0; }
  const q = m.log.poss.filter((p) => p.team === 0); R.push([i, art, +c, +on, ps, q.reduce((s, p) => s + p.passes, 0), q.length]); sw.on = keep;
}
fs.writeFileSync(out, JSON.stringify(R));
