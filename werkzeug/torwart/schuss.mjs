// schuss.mjs <dir> <out> <Start> <n> <Teil>: gemischte Spiele auf dem Großfeld (Kader und Spielweise je Spiel zufällig), jedes 4. Spiel ab Start+Teil.
// Ausgabe je Spiel: [Tore 0, Tore 1, Stil 0, Stil 1, Stärke 0, Stärke 1, Pässe, angekommen, Schüsse, Chancenwert, Schüsse nach 4+ Pässen, Besitze]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { shotXg } = await I('sim/chances.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [], M = [];
const pitch = PITCHES.grossfeld, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  // const kraft = ks.map((k) => { const v = k.slice(0, 11).map((p) => { const x = Object.values(p.attrs).filter((y) => typeof y === 'number'); return x.reduce((s, y) => s + y, 0) / x.length; }); return +(v.reduce((s, y) => s + y, 0) / v.length).toFixed(4); });
  let ecken = 0, letzte = null, S = null; const fin = (r) => { if (S) { G.push([...S, r]); S = null; } };
  while (m.phase !== 'ended') {
    const sc = m.score[0] + m.score[1]; stepMatch(m, undefined, 1 / 60);
    if (S && m.score[0] + m.score[1] > sc) fin('Goal');
    for (const e of m.events) {
      if ((e.type === 'save' || e.type === 'catch') && S && m.players.find((q) => q.id === e.playerId)?.team !== S[11]) fin('Saved');
      if ((e.type === 'shot' || (e.type === 'header' && e.onGoal)) && m.penaltyKick !== m.time && !(m.setPiece && m.time - (m.setPiece.takenAt ?? -9) < 0.3)) {
        fin('Other'); const p = m.players.find((q) => q.id === e.playerId), o = m.players.find((q) => q.team !== p?.team && q.role === 'gk'); if (!p || !o) continue;
        const dir = Math.sign(m.ball.vel.x), gx = dir * pitch.halfLength, x = Math.abs(gx - p.pos.x), t = (gx - m.ball.pos.x) / m.ball.vel.x;
        S = [+x.toFixed(2), +p.pos.z.toFixed(2), +Math.abs(gx - o.pos.x).toFixed(2), +o.pos.z.toFixed(2), +(m.ball.pos.z + m.ball.vel.z * t).toFixed(2), +Math.hypot(m.ball.vel.x, m.ball.vel.z).toFixed(1), +o.attrs.keeping.toFixed(2), +p.attrs.shooting.toFixed(2), i, m.time, e.type === 'header' ? 1 : 0, p.team, +shotXg(m, p, { head: e.type === 'header', show: true }).toFixed(3), globalThis.__xf ?? null];
      }
    }
    if (S && m.time - S[9] > 3) fin('Other');
    if (m.setPiece?.type === 'corner' && m.setPiece !== letzte) (letzte = m.setPiece), ecken++;
    m.events.length = 0;
  }
  fin('Other');
  M.push([i, ...m.score, ecken]);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
fs.writeFileSync(out.replace('.json', '.spiele'), JSON.stringify(M));
