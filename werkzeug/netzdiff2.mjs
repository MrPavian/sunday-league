// Erste Abweichung der Spieler (nicht des Balls) nach einem Tor: node netzdiff2.mjs <Neu> <Alt> <venue> <Seed>
const [A, B, venue, s] = process.argv.slice(2);
const load = async (R) => ({ ...(await import(`${R}/src/sim/match.js`)), ...(await import(`${R}/src/sim/pitch.js`)) }); const [a, b] = [await load(A), await load(B)];
const mk = (l) => l.createMatch({ seed: +s, pitch: l.PITCHES[venue], human: false, level: 5 }), m = mk(a), n = mk(b); let ph = '';
for (let i = 0; i < 60 * 1200 && m.phase !== 'ended'; i++) { const e1 = m.events.length; a.stepMatch(m, undefined, 1 / 60); b.stepMatch(n, undefined, 1 / 60);
  const ev = [m, n].map((q) => q.events.map((e) => e.type).join(',')); if (m.phase !== ph) (ph = m.phase); m.events.length = n.events.length = 0;
  const d = m.players.findIndex((p, k) => Math.hypot(p.pos.x - n.players[k].pos.x, p.pos.z - n.players[k].pos.z) > 1e-9); if (ev[0] !== ev[1] || m.phase !== n.phase || d >= 0) { console.log(`Seed ${s} t ${m.time.toFixed(2)} Phase ${m.phase}/${n.phase} Ereignisse [${ev}] Spieler ${d} ${m.players[d]?.role} Rest ${m.phaseTimer?.toFixed(2)}`, m.ball.pos, n.ball.pos, m.ball.vel); break; } }
