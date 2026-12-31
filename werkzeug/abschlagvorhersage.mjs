// Lässt sich der Abschlag des Torwarts AHEAD s vorher erkennen (Zeitpunkt und Art)? node abschlagvorhersage.mjs <Repo> <venue> <Seeds,…> [AHEAD]
const [R, v, seeds, ah = '0.4'] = process.argv.slice(2); const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'), { PITCHES } = await import(R + '/src/sim/pitch.js'), { releasePlan } = await import(R + '/src/sim/ai/keeper.js');
let n = 0, late = 0, kind = 0, off = [], abort = 0; const A = +ah;
for (const s of seeds.split(',')) { const m = createMatch({ seed: +s, pitch: PITCHES[v], human: false, aiCoach: false, level: 8 }); let last = null, g = null;
  for (let i = 0; i < 60 * 900 && m.phase !== 'end'; i++) {
    const p = m.phase === 'play' ? m.players.find((q) => q.role === 'gk' && m.ball.holder === q.id) : null;
    if (p) { const q = releasePlan(m, p); if (q.left <= A && !g) g = { t: m.time, id: p.id, lofted: !q.mate, left: q.left }; else if (g && q.left > A + 0.1) (g = null), abort++; }
    stepMatch(m, undefined, 1 / 60); m.events.length = 0; const r = m.keeperRelease;
    if (r && r.time !== last) { last = r.time; n++; if (!g || g.id !== r.id) late++; else { off.push(r.time - g.t - g.left); if (g.left < A - 0.05) late++; if (g.lofted !== r.lofted) kind++; } g = null; } } }
off.sort((a, b) => a - b); console.log(v, n, 'mal · Vorlauf zu kurz', late, '· andere Art als erwartet', kind, '· abgebrochen', abort, '· Zeitfehler s', off[0]?.toFixed(3), off[off.length >> 1]?.toFixed(3), off.at(-1)?.toFixed(3));
