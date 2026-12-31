// Ganze Spiele schnell vergleichen (Spieler, Stand, Ball außerhalb des Torjubels): node netzgleich.mjs <Neu> <Alt> <venue> <Seeds>
const [A, B, venue, seeds] = process.argv.slice(2);
const load = async (R) => ({ ...(await import(`${R}/src/sim/match.js`)), ...(await import(`${R}/src/sim/pitch.js`)) }); const [a, b] = [await load(A), await load(B)];
for (const s of seeds.split(',')) { const mk = (l) => l.createMatch({ seed: +s, pitch: l.PITCHES[venue], human: false, level: 5 }), m = mk(a), n = mk(b); let bad = null, far = [0, 0];
  for (let i = 0; i < 60 * 1200 && m.phase !== 'ended' && !bad; i++) { a.stepMatch(m, undefined, 1 / 60); b.stepMatch(n, undefined, 1 / 60); m.events.length = n.events.length = 0;
    if (m.phase === 'goal') [m, n].forEach((q, k) => (far[k] = Math.max(far[k], Math.abs(q.ball.pos.x) - m.pitch.halfLength)));
    else if (m.ball.pos.x !== n.ball.pos.x || m.ball.pos.z !== n.ball.pos.z) bad = 'Ball';
    if (m.phase !== n.phase || m.players.some((p, k) => p.pos.x !== n.players[k].pos.x || p.pos.z !== n.players[k].pos.z || p.stamina !== n.players[k].stamina)) bad = 'Spieler'; }
  console.log(`${venue} ${s}: ${bad ? `ANDERS (${bad}) bei ${m.time.toFixed(1)} s` : 'gleich'} · ${m.score.join(':')} · Ball beim Jubel höchstens ${far[0].toFixed(2)} m hinter der Linie (vorher ${far[1].toFixed(2)})`); }
