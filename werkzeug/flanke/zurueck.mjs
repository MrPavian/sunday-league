// zurueck.mjs: Mittelfeld/Sturm ohne Ball, Gegner hat ihn, > 6 m vor dem Sollplatz: [Rolle, s seit Verlust, Rückstand m, Tempo m/s, Höchsttempo, Kraft, Auftrag, Tempo Richtung eigenes Tor]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/players.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const pitch = PITCHES.grossfeld, H = pitch.halfLength, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const R = []; let k = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (++k % 15 || m.phase !== 'play') continue;
    for (const p of m.players) {
      const la = m.lostAt?.[p.team] ?? -99, lo = m.lostAt?.[1 - p.team] ?? -99; if (la < lo || p.role === 'gk' || p.state !== 'normal' || m.chasers?.[p.team] === p.id) continue;
      const t = m.tactics[p.id]; if (!t) continue; const s = attackDir(m, p.team), d = (p.pos.x - t.x) * s;
      R.push([p.role, +(m.time - la).toFixed(1), +d.toFixed(1), +Math.hypot(p.vel.x, p.vel.z).toFixed(1), +(p.attrs.speed ?? p.attrs.pace ?? 0).toFixed(2), +p.stamina.toFixed(2), t.type, +(-p.vel.x * s).toFixed(1), m.team3 ?? 0]);
    }
  }
  G.push(R);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
