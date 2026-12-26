// flanken.mjs <dir> <out> <Teil> <n>: Flügelteam wie in tests/fluegelumbau.test.js (600 s, Flügelspiel gegen Ausgewogen), neue Startwerte, mit und ohne CONTACT
import fs from 'node:fs'; import path from 'node:path'; const [dir, out, part, n] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { CONTACT } = await I('sim/contact.js'), { WING_REBUILD } = await I('sim/wing.js');
const pitch = PITCHES.grossfeld, t0 = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = systemFormation(11, t0.system).map((f) => f.role), R = [];
for (let i = +part; i < +n; i += 2) for (const c of [false, true]) for (const w of [false, true]) {
  CONTACT.on = c; WING_REBUILD.on = w; const seed = 73000 + i, m = createMatch({ seed, pitch, human: false, aiCoach: false, duration: 600, teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: k ? 'ausgewogen' : 'fluegel' } })) });
  const bx = m.pitch.penaltyBox, s = attackDir; let all = 0, empty = 0, head = 0, deep = 0, was = false;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60);
    const b = m.ball.pos, d = s(m, 0), at = m.phase === 'play' && b.x * d > m.pitch.halfLength - bx.depth - 8 && Math.abs(b.z) > bx.halfWidth && m.players.find((q) => q.id === m.ball.lastTouch)?.team === 0; if (at && !was) deep++; was = at;
    for (const e of m.events) { const q = m.players.find((x) => x.id === e.playerId); if (q?.team !== 0) continue; if (e.type === 'header' && e.onGoal) head++; if (e.type !== 'pass' || !e.cross) continue; all++;
      if (!m.players.some((o) => o.team === 0 && o !== q && o.role !== 'gk' && Math.abs(o.pos.x - d * m.pitch.halfLength) < bx.depth && Math.abs(o.pos.z) < bx.halfWidth)) empty++; }
    m.events.length = 0; }
  R.push([i, +c, +w, all, empty, head, deep, m.score[0], m.score[1]]);
}
fs.writeFileSync(out, JSON.stringify(R));
