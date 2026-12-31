// mauer.mjs <dir> <out> <Start> <n> <Teil>: Spielweise STYLE (Mannschaft 0) gegen die sechs anderen, Platz PLATZ, Kader je Spiel zufällig. Ausgabe [Tore, Gegentore, Chancenwert, Chancenwert Gegner, Schüsse, Schüsse Gegner]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { shotXg } = await I('sim/chances.js');
const S0 = process.env.STYLE ?? 'mauern', ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'].filter((x) => x !== S0), BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const [PZ, NIV] = { parkplatz: [5, 1], ascheplatz: [5, 1], rasenplatz: [7, 1], sportplatz: [9, 3], grossfeld: [11, 5] }[process.env.PLATZ], pitch = PITCHES[process.env.PLATZ], t = normalizeTactic(TEAM_PRESETS[0].tactic, PZ), roles = [...systemFormation(PZ, t.system).map((f) => f.role), ...(PZ > 7 ? BENCH : [])];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(610000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(600000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, NIV)));
  const m = createMatch({ seed: 620000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: k ? ST[Math.floor(i / 4) % 6] : S0 } })) }), xg = [0, 0], sh = [0, 0];
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) { const p = m.players.find((q) => q.id === e.playerId); if (p && m.penaltyKick !== m.time) { sh[p.team]++; xg[p.team] += shotXg(m, p, { head: e.type === 'header' }); } } m.events.length = 0; }
  G.push([i, ...m.score, ...xg.map((x) => +x.toFixed(3)), ...sh]);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
