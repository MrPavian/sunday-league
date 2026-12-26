// zwei.mjs <dir> <out> <Teil von 4> <n>: „Sicher“ (Pässe Mannschaft 0) und BOX_PLAY (Schüsse aus dem Strafraum, beide Mannschaften), Zählung wie in den Tests, neue Startwerte, mit und ohne CONTACT
import fs from 'node:fs'; import path from 'node:path'; const [dir, out, part, n] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { SAFE_ORDER } = await I('sim/philosophy.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { setOrder } = await I('sim/plan.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { CONTACT } = await I('sim/contact.js'), { BOX_PLAY } = await I('sim/boxplay.js');
const pitch = PITCHES.grossfeld, t0 = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = systemFormation(11, t0.system).map((f) => f.role), R = [];
const inBox = (m, q, d) => m.pitch.halfLength - q.x * d < m.pitch.penaltyBox.depth && Math.abs(q.z) < m.pitch.penaltyBox.halfWidth;
for (let i = +part; i < +n; i += 4) for (const c of [false, true]) for (const on of [false, true]) {
  CONTACT.on = c; SAFE_ORDER.on = on; let seed = 74000 + i, ps = 0, box = 0;
  let m = createMatch({ seed, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) }); setOrder(m, 0, 'risk', 'sicher', { by: 'ai' });
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'pass' && !e.cross && m.players.find((q) => q.id === e.playerId)?.team === 0) ps++; m.events.length = 0; }
  SAFE_ORDER.on = true; const keep = BOX_PLAY.on; BOX_PLAY.on = on; m = createMatch({ seed: seed + 1000, pitch, human: false, aiCoach: false });
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { if (e.type !== 'shot') continue; const p = m.players.find((q) => q.id === e.playerId); if (p && inBox(m, p.pos, attackDir(m, p.team))) box++; } m.events.length = 0; }
  BOX_PLAY.on = keep; R.push([i, +c, +on, ps, box]);
}
fs.writeFileSync(out, JSON.stringify(R));
