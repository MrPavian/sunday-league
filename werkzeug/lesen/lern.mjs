// lern.mjs <dir> <out> <Teil> <n> <Seite|-> : Mannschaft 0 greift auf Befehl über eine Seite an (oder frei). Je Halbzeit: Ballaktionen in der gegnerischen Hälfte je Spieler und Seite, Tore, Chancenwert. SET wie sonst
import fs from 'node:fs'; const [dir, out, part, n, side] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error(s); o[ks.at(-1)] = JSON.parse(v); }
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { setOrder } = await I('sim/plan.js'), { shotXg } = await I('sim/chances.js'), G = [];
for (let i = +part; i < +n; i += 4) { const m = createMatch({ seed: 73000 + (+process.env.AB || 0) + i, pitch: PITCHES.grossfeld, human: false, aiCoach: false }); if (side !== '-') setOrder(m, 0, 'side', side);
  const H = [0, 1].map(() => [0, 1].map(() => ({ by: {}, L: 0, M: 0, R: 0, n: 0, xg: 0 }))); let last = null;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); const b = m.ball, h = Math.min(1, m.half - 1);
    for (const e of m.events) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) { const p = m.players.find((q) => q.id === e.playerId); if (p) H[h][p.team].xg += shotXg(m, p, { head: e.type === 'header' }); } m.events.length = 0;
    if (m.phase === 'play' && b.lastTouch !== last) { last = b.lastTouch; const p = m.players.find((q) => q.id === last); if (!p || p.role === 'gk') continue; const s = attackDir(m, p.team); if (b.pos.x * s < 0) continue; const C = H[h][p.team], z = b.pos.z * s; C.n++; C.by[p.id] = (C.by[p.id] ?? 0) + 1; C[z < -11.33 ? 'L' : z > 11.33 ? 'R' : 'M']++; } }
  G.push({ i, tore: [...m.score], H, read: m.read?.map((r) => ({ n: r.n, by: r.by, z: r.z })) }); }
fs.writeFileSync(out, JSON.stringify(G));
