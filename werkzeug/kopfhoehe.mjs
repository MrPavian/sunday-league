// Wie hoch und wie weit vor dem Spieler ist der Ball bei Kopfbällen, wie bei Volleys? node kopfhoehe.mjs <Repo> <venue> <Seeds,…> <Sekunden>
const [R, venue, seeds, secs] = process.argv.slice(2), imp = (f) => import(`${R}/src/${f}`), { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const H = [], V = [], q = (a, p) => (a.sort((x, y) => x - y), a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(2) : '-');
for (const seed of seeds.split(',')) { const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }); let by = 0;
  for (let i = 0; i < secs * 60; i++) { by = m.ball.pos.y; const bx = m.ball.pos.x, bz = m.ball.pos.z; stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) { const p = m.players.find((x) => x.id === e.playerId); if (!p) continue; const o = { y: by, d: Math.hypot(bx - p.pos.x, bz - p.pos.z), v: Math.hypot(p.vel.x, p.vel.z), goal: !!e.onGoal }; if (e.type === 'header') H.push(o); else if ((e.type === 'shot' || e.type === 'pass') && by > 0.7) V.push(o); }
    m.events.length = 0; if (m.phase === 'ended') break; } }
for (const [n, L] of [['Kopfball', H], ['Kopfball aufs Tor', H.filter((o) => o.goal)], ['Volley/hoher Ball > 0,7 m', V]]) console.log(venue, n, L.length, '· Höhe 5/25/50/75/95 %', [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => q(L.map((o) => o.y), p)).join(' / '), 'm · Abstand', [0.5, 0.95].map((p) => q(L.map((o) => o.d), p)).join(' / '), 'm · Tempo', q(L.map((o) => o.v), 0.5), '· tiefer als 1,2 m:', L.filter((o) => o.y < 1.2).length);
