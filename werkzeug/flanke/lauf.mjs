// lauf.mjs <dir> <out> <Start> <n> <Teil>: Läufe mit Ball (gleicher Spieler, ≥ 1 s): [x0, |z0|, x1, |z1|, Dauer]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/players.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const pitch = PITCHES.grossfeld, H = pitch.halfLength, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const R = []; let c = null; const z = () => { if (c && c.t1 - c.t >= 1) R.push([c.x, c.z, c.x1, c.z1, +(c.t1 - c.t).toFixed(1)]); c = null; };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0;
    const q = m.players.find((p) => p.id === m.ball.lastTouch); if (m.phase !== 'play' || !q || q.role === 'gk' || Math.hypot(q.pos.x - m.ball.pos.x, q.pos.z - m.ball.pos.z) > 1.6) { z(); continue; }
    const s = attackDir(m, q.team), x = H - q.pos.x * s, az = Math.abs(q.pos.z);
    if (!c || c.id !== q.id) { z(); c = { id: q.id, t: m.time, x: +x.toFixed(1), z: +az.toFixed(1) }; }
    c.t1 = m.time; c.x1 = +x.toFixed(1); c.z1 = +az.toFixed(1);
  }
  G.push(R);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
