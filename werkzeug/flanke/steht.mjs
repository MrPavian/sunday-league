// steht.mjs: Verteidiger bei Ball in der Mitte: je Pass [x Ball, [[Rolle, |home z|, Auftrag, x, z, Ziel x, Ziel z]…]]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/players.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const pitch = PITCHES.grossfeld, H = pitch.halfLength, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const R = []; let f = null; const at = (s, q) => [+(H - q.x * s).toFixed(1), +q.z.toFixed(1)];
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    const q = m.players.find((c) => c.id === m.ball.lastTouch);
    if (f && (m.phase !== 'play' && m.time > f.t + 0.05 || (q && q.id !== f.id))) { R.push([...f.r, ...at(f.s, m.ball.pos), m.phase === 'play' && q?.team === f.team ? 1 : 0, f.a, f.b]); f = null; }
    for (const e of m.events) {
      const p = m.players.find((c) => c.id === e.playerId); if (!p || e.type !== 'pass' || (m.setPiece?.takerId === p.id && m.time - (m.setPiece.takenAt ?? -9) < 1)) continue;
      const s = attackDir(m, p.team), a = at(s, p.pos); if (a[0] < 16.5 || a[0] > 60) continue;
      if (Math.abs(a[1]) < 12 && a[0] >= 25) R.push([a[0], +(m.time - (m.lostAt?.[1 - p.team] ?? -99)).toFixed(1), m.players.filter((c) => c.team !== p.team && c.role !== 'gk').map((c) => { const t = m.tactics[c.id]; return [c.role, +Math.abs(c.home.z).toFixed(0), t?.type ?? 'jagt', ...at(s, c.pos), ...(t ? at(s, t) : [0, 0])]; })]);
    }
    m.events.length = 0;
  }
  G.push(R);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
