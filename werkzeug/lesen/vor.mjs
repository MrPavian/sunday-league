// vor.mjs <dir> <Teil> <n>: Raumgewinn nach vorn in der mittleren Zone je Mittel (Führen, Pass, sonst) und Bahn; Eintritte ins letzte Drittel: womit, wer, aus welcher Bahn; Passwahl aus der Mitte
const [dir, part, n] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`); const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js');
const R = { sp: 0, m: {}, t: {}, ein: {}, pass: {}, start: {} }, add = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v), L = (z) => (Math.abs(z) < 11.33 ? 'Mitte' : Math.abs(z) < 20.16 ? 'halb' : 'außen');
for (let i = +part; i < +n; i += 4) { const m = createMatch({ seed: 72000 + i, pitch: PITCHES.grossfeld, human: false, aiCoach: false }); R.sp++; let lx = null, own = null, h = m.pitch.halfLength;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); const t = m.lastTouchTeam, b = m.ball;
    for (const e of m.events) if (e.type === 'pass') { const p = m.players.find((q) => q.id === e.playerId), g = m.pass?.targetId && m.players.find((q) => q.id === m.pass.targetId); if (p && g && p.role !== 'gk') { const s = attackDir(m, p.team); if (Math.abs(p.pos.x) < h / 3) add(R.pass, `${L(p.pos.z)}>${L(g.pos.z)}`); } }
    m.events.length = 0; if (m.phase !== 'play' || t == null) { lx = null; own = null; continue; } const s = attackDir(m, t), x = b.pos.x * s;
    if (own === t && lx != null) { const how = b.lastAction === 'dribble' ? 'Führen' : b.lastAction === 'pass' ? 'Pass' : 'sonst'; if (Math.abs(x) < h / 3) { add(R.m, how + ' ' + L(b.pos.z), x - lx); add(R.t, how + ' ' + L(b.pos.z), 1 / 60); } if (x > h / 3 && lx <= h / 3) { const p = m.players.find((q) => q.id === b.lastTouch); add(R.ein, `${how} ${p?.role ?? '?'} ${L(b.pos.z)}`); } }
    else if (own !== t && Math.abs(x) < h) { add(R.start, (x < -h / 3 ? 'hinten ' : x < h / 3 ? 'mitte ' : 'vorn ') + L(b.pos.z)); }
    own = t; lx = x; } }
console.log(JSON.stringify(R));
