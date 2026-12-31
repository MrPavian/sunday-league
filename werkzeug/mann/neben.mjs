// neben.mjs <dir> <an 0/1> <Teil> <n>: Kraft am Ende, Fouls, Elfmeter, Abseits, Ecken, Strecke; Abstände (zwei Spieler näher als 0,6 m, je Sekunde im Spiel) und längste Dauer
const [dir, an, part, n] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`); const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { MAN_MARK } = await I('sim/manmark.js'); MAN_MARK.on = an === '1';
const R = { spiele: 0, kraft: 0, kraftN: 0, foul: 0, elf: 0, abseits: 0, ecke: 0, km: 0, sek: 0, eigen: 0, geg: 0, eigenBox: 0, lang: 0 };
for (let i = +part; i < +n; i += 4) { const m = createMatch({ seed: 70000 + i, pitch: PITCHES.grossfeld, human: false, aiCoach: false }), run = new Map(); let k = 0, el = null; R.spiele++;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { if (e.type === 'foul') R.foul++; if (e.type === 'offside') R.abseits++; if (e.type === 'corner') R.ecke++; } m.events.length = 0; if (m.penaltyKick && m.penaltyKick !== el) { el = m.penaltyKick; R.elf++; }
    if (m.phase !== 'play') continue; const P = m.players.filter((p) => p.role !== 'gk' && p.state === 'normal'); for (const p of P) R.km += Math.hypot(p.vel.x, p.vel.z) / 60 / 1000; if (++k % 6) continue; R.sek += 0.1;
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { const d = Math.hypot(P[a].pos.x - P[b].pos.x, P[a].pos.z - P[b].pos.z), key = P[a].id + '|' + P[b].id; if (d < 0.6) { const t = (run.get(key) ?? 0) + 0.1; run.set(key, t); if (P[a].team === P[b].team) { R.eigen += 0.1; R.lang = Math.max(R.lang, t); } else R.geg += 0.1; } else run.delete(key); } }
  for (const p of m.players) if (p.role !== 'gk') (R.kraft += p.stamina), R.kraftN++; }
console.log(JSON.stringify(R));
