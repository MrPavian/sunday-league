// platz.mjs = spiel.mjs für alle Plätze (Umgebung PLATZ); 
// platz.mjs <dir> <out> <Start> <n> <Teil>: gemischte Spiele auf dem Großfeld (Kader und Spielweise je Spiel zufällig), jedes 4. Spiel ab Start+Teil.
// Ausgabe je Spiel: [Tore 0, Tore 1, Stil 0, Stil 1, Stärke 0, Stärke 1, Pässe, angekommen, Schüsse, Chancenwert, Schüsse nach 4+ Pässen, Besitze, Kopfbälle aufs Tor, Kopfballtore, Ecken]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { shotXg } = await I('sim/chances.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const [PZ, NIV] = { parkplatz: [5, 1], ascheplatz: [5, 1], rasenplatz: [7, 1], sportplatz: [9, 3], grossfeld: [11, 5] }[process.env.PLATZ], pitch = PITCHES[process.env.PLATZ], t = normalizeTactic(TEAM_PRESETS[0].tactic, PZ), roles = [...systemFormation(PZ, t.system).map((f) => f.role), ...(PZ > 7 ? BENCH : [])];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, NIV))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const kraft = ks.map((k) => { const v = k.slice(0, PZ).map((p) => { const x = Object.values(p.attrs).filter((y) => typeof y === 'number'); return x.reduce((s, y) => s + y, 0) / x.length; }); return +(v.reduce((s, y) => s + y, 0) / v.length).toFixed(4); });
  let bumps = 0, s = 0, xg = 0, kett = 0, kopf = 0, kopfT = 0, ecken = 0, sp = null;
  while (m.phase !== 'ended') {
    const vor = m.score[0] + m.score[1]; stepMatch(m, undefined, 1 / 60);
    if (m.score[0] + m.score[1] > vor && m.ball.lastAction === 'header') kopfT++;
    if (m.setPiece?.type === 'corner' && m.setPiece !== sp) (sp = m.setPiece), ecken++;
    for (const e of m.events) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) { const p = m.players.find((q) => q.id === e.playerId); if (p && m.penaltyKick !== m.time) { s++; if (e.type === 'header') kopf++; xg += shotXg(m, p, { head: e.type === 'header' }); if (m.log.cur?.team === p.team && m.log.cur.passes >= 4) kett++; } }
    m.events.length = 0;
  }
  G.push([...m.score, ...st, ...kraft, m.log.passes.length, m.log.passes.filter((q) => q.done).length, s, +xg.toFixed(3), kett, m.log.poss.length, kopf, kopfT, ecken]);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
