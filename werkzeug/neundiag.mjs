// Was macht die Spitze mit und ohne „Stürmer lässt sich fallen“? node neundiag.mjs <Repo> <Platz> <Befehl|-> <Spiele> <Startwert>
const [repo, id, order, n, from] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js'), { PITCHES } = await import(repo + '/src/sim/pitch.js'), plan = await import(repo + '/src/sim/plan.js'), { attackDir } = await import(repo + '/src/sim/players.js');
let T = 0, F = 0; const pitch = PITCHES[id], [g, v] = order.split(':'), Z = ['eigenes', 'mittleres', 'Angriffs'];
const S = Z.map(() => ({ k: 0, dBall: 0, line: 0, near: 0, ahead: 0, opp: 0, midAhead: 0 })), P = { in: 0, all: 0, done: 0, long: 0, fwdShots: 0, shots: 0, box: 0, boxK: 0 };
for (let i = 0; i < +n; i++) for (const t of [0, 1]) {
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) }); if (order !== '-') plan.setOrder(m, t, g, v);
  let last = null;
  for (let k = 0; m.phase !== 'ended'; k++) {
    stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'shot') { const q = m.players.find((p) => p.id === e.playerId); if (q?.team === t) { P.shots++; if (q.role === 'fwd') P.fwdShots++; } } m.events.length = 0;
    const h0 = m.players.find((p) => p.id === m.ball.holder); if (h0) last = h0; if (k % 15 || m.phase !== 'play' || last?.team !== t) continue; T++; // Ballbesitz: auch während der Ball unterwegs ist
    if (last.role === 'fwd') { F++; continue; }
    const s = attackDir(m, t), bx = m.ball.pos.x * s, z = Math.min(2, Math.max(0, Math.floor(((bx / pitch.halfLength + 1) / 2) * 3))), o = m.players.filter((p) => p.team !== t && p.state === 'normal');
    const line = Math.max(...o.filter((p) => p.role !== 'gk').map((p) => p.pos.x * s));
    for (const p of m.players) if (p.team === t && p.role === 'fwd') { const q = S[z]; q.k++; q.dBall += p.pos.x * s - bx; q.line += line - p.pos.x * s; q.near += Math.min(...o.map((e) => Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z))); }
    S[z].ahead += m.players.filter((p) => p.team === t && p.pos.x * s > bx + 2).length; S[z].midAhead += m.players.filter((p) => p.team === t && p.role === 'mid' && p.pos.x * s > line - 4).length; S[z].opp++;
  }
  const L = (m.log?.passes ?? []).filter((x) => x.team === t); P.all += L.length; P.done += L.filter((x) => x.done).length; P.in += L.filter((x) => m.players.find((p) => p.id === x.targetId)?.role === 'fwd').length;
}
const G = 2 * +n; console.log(`Bildproben ${T}, Spitze selbst am Ball ${((100 * F) / T).toFixed(0)} %`); console.log(`${id} ${order}: Pässe je Spiel ${(P.all / G).toFixed(1)}, angekommen ${Math.round((100 * P.done) / P.all)} %, an die Spitze ${(P.in / G).toFixed(1)}; Schüsse ${(P.shots / G).toFixed(1)}, davon Spitze ${(P.fwdShots / G).toFixed(1)}`);
S.forEach((q, z) => q.k && console.log(`   Ball im ${Z[z]}drittel (${Math.round((100 * q.opp) / T)} %): Spitze ${(q.dBall / q.k).toFixed(1)} m vor dem Ball, ${(q.line / q.k).toFixed(1)} m vor der letzten Linie, Gegner ${(q.near / q.k).toFixed(1)} m weg; vor dem Ball ${(q.ahead / q.opp).toFixed(1)} Mann, Mittelfeld an der letzten Linie ${(q.midAhead / q.opp).toFixed(2)}`));
