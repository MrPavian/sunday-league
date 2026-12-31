// drittel.mjs <dir> <out> <Start> <n> <Teil>: Ballaktionen im Angriffsdrittel (ab 35 m vor der Grundlinie) aus dem Spiel: [Art, x0, z0, x1, z1, angekommen, Flanke]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/players.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const pitch = PITCHES.grossfeld, H = pitch.halfLength, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const R = []; let f = null, lt = null, lx = null, stand = -9; const at = (s) => [+(H - m.ball.pos.x * s).toFixed(1), +(m.ball.pos.z).toFixed(1)];
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); if (m.phase === 'setpiece') stand = m.time;
    for (const e of m.events) {
      const p = m.players.find((q) => q.id === e.playerId); if (!p || (e.type !== 'pass' && e.type !== 'shot')) continue;
      const s = attackDir(m, p.team), x = H - p.pos.x * s; if (f) { R.push([...f.r, ...at(f.s), 0, f.c]); f = null; }
      if (e.type === 'shot') { if (x <= 35) R.push(['Shot', +x.toFixed(1), +p.pos.z.toFixed(1), 0, 0, 1, 0]); lt = null; continue; }
      f = { r: ['Pass', +x.toFixed(1), +p.pos.z.toFixed(1)], s, team: p.team, id: p.id, c: e.cross ? 1 : 0, sp: m.setPiece?.takerId === p.id && m.time - (m.setPiece.takenAt ?? -9) < 1, t: m.time }; lt = null;
    }
    const q = m.players.find((c) => c.id === m.ball.lastTouch);
    if (f && (m.phase !== 'play' && m.time > f.t + 0.05 || (q && q.id !== f.id))) { const a = at(f.s); if (!f.sp && (f.r[1] <= 35 || a[0] <= 35)) R.push([...f.r, ...a, m.phase === 'play' && q?.team === f.team ? 1 : 0, f.c]); f = null; lt = q; lx = null; }
    if (!f && q && m.phase === 'play') { if (lt && lt.team !== q.team && m.ball.lastAction !== 'shoot') { const s = attackDir(m, lt.team), a = at(s); if (a[0] <= 35) R.push(['Verlust', ...a, ...a, 0, 0]); } lt = q; }
    m.events.length = 0;
  }
  G.push({ i, r: R, poss: m.log.poss.length });
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
