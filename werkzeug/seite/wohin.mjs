// wohin.mjs <dir> <out> <Befehl|-> <Teil> <n> <Start>: was wird aus jedem Eintritt ins letzte Drittel (Großfeld, Mannschaft 0)? Bahn des Eintritts -> Schuss, Flanke, verlorener Pass, Zweikampf, Rückzug, Aus/Ecke
import fs from 'node:fs'; const [dir, out, order, part, n, a = '0'] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error(s); o[ks.at(-1)] = JSON.parse(v); }
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { setOrder } = await I('sim/plan.js'), { shotXg } = await I('sim/chances.js'), E = [];
for (let i = +a + +part; i < +a + +n; i += 4) { const m = createMatch({ seed: 90000 + i, pitch: PITCHES.grossfeld, human: false, aiCoach: false }); if (order !== '-') setOrder(m, 0, ...order.split(':'));
  const hl = m.pitch.halfLength, hw = m.pitch.halfWidth, B = (z) => (z < -hw / 3 ? 0 : z > hw / 3 ? 2 : 1); let lx = null, own = null, c = null; const zu = (g) => { if (c) { c.ende = g; c.t = +(m.time - c.t0).toFixed(1); E.push(c); c = null; } };
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); const s = attackDir(m, 0), x = m.ball.pos.x * s, z = m.ball.pos.z * s;
    for (const e of m.events) { const p = m.players.find((q) => q.id === e.playerId); if (!p || p.team !== 0) { if (c && e.type === 'tackle' ) c.zk = 1; continue; } if (!c) continue;
      if (e.type === 'pass' && e.cross) c.fl = (c.fl ?? 0) + 1; else if (e.type === 'pass') c.pa = (c.pa ?? 0) + 1; if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) { c.xg = (c.xg ?? 0) + shotXg(m, p, { head: e.type === 'header' }); c.sch = (c.sch ?? 0) + 1; } } m.events.length = 0;
    const t = m.lastTouchTeam; if (m.phase !== 'play') { zu(m.phase); lx = null; own = null; continue; }
    if (t === 1) { if (own === 0) zu('weg'); own = 1; lx = null; continue; }
    if (own === 0 && c && x < hl / 6) zu('zurueck');
    if (own === 0 && lx != null && lx <= hl / 3 && x > hl / 3 && !c) { const f = m.players.filter((p) => p.team === 0 && p.role !== 'gk' && p.id !== m.ball.lastTouch); c = { b: B(z), t0: m.time, vor: f.filter((p) => p.pos.x * s > x - 2).length, nah: f.filter((p) => Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) < 12).length, geg: m.players.filter((p) => p.team === 1 && p.role !== 'gk' && p.pos.x * s > x).length, tief: 0 }; }
    if (c) { c.tief = Math.max(c.tief, x / hl); c.box = Math.max(c.box ?? 0, m.players.filter((p) => p.team === 0 && p.role !== 'gk' && hl - p.pos.x * s < 16.5 && Math.abs(p.pos.z) < 20).length); }
    if (t === 0) own = 0; lx = x; } }
fs.writeFileSync(out, JSON.stringify(E));
