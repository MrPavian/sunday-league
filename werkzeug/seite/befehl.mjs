// befehl.mjs <dir> <out> <Platz> <Befehl|-> <Teil> <n> <Start>: Mannschaft 0 mit Befehl (z. B. side:left), gleiche Paarungen je Startwert. Je Spiel: Tore, Chancenwert, Schüsse, Eintritte ins letzte Drittel je Bahn,
// Torschüsse je Bahn, Stellung der Stürmer und der ballfernen Außen bei Ball im letzten Drittel. SET wie sonst
import fs from 'node:fs'; const [dir, out, venue, order, part, n, a = '0'] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error(s); o[ks.at(-1)] = JSON.parse(v); }
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { setOrder } = await I('sim/plan.js'), { shotXg } = await I('sim/chances.js'), G = [];
for (let i = +a + +part; i < +a + +n; i += 4) { const m = createMatch({ seed: 90000 + i, pitch: PITCHES[venue], human: false, aiCoach: false }); if (order !== '-') setOrder(m, 0, ...order.split(':'));
  const T = [0, 1].map(() => ({ xg: 0, sch: 0, ein: [0, 0, 0], ball: [0, 0, 0], st: 0, stn: 0, box: 0, boxn: 0 })), hl = m.pitch.halfLength, hw = m.pitch.halfWidth, B = (z) => (z < -hw / 3 ? 0 : z > hw / 3 ? 2 : 1); let lx = null, own = null, k = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) { const p = m.players.find((q) => q.id === e.playerId); if (p) { T[p.team].xg += shotXg(m, p, { head: e.type === 'header' }); T[p.team].sch++; } } m.events.length = 0;
    const t = m.lastTouchTeam; if (m.phase !== 'play' || t == null) { lx = null; own = null; continue; } const s = attackDir(m, t), x = m.ball.pos.x * s, z = m.ball.pos.z * s, C = T[t];
    if (own === t && lx != null && lx <= hl / 3 && x > hl / 3) C.ein[B(z)]++; own = t; lx = x;
    if (++k % 30 === 0 && x > 0) { C.ball[B(z)]++; if (x > hl / 3) { const f = m.players.filter((p) => p.team === t && p.role === 'fwd'); for (const p of f) (C.st += Math.abs(p.pos.z) / hw), C.stn++; C.boxn++; C.box += m.players.filter((p) => p.team === t && p.role !== 'gk' && p.id !== m.ball.lastTouch && hl - p.pos.x * s < hl * 0.31 && Math.abs(p.pos.z) < hw * 0.6).length; } } }
  G.push({ i, tore: [...m.score], T }); }
fs.writeFileSync(out, JSON.stringify(G));
