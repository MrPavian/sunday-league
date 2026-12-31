// Wie oft, wie schnell und wie weit wirft oder schlägt der Torwart ab? node abwurfarten.mjs <Repo> <venue> <Seeds,…> (ganze Spiele, nur Simulation)
const [R, v, seeds] = process.argv.slice(2); const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'), { PITCHES } = await import(R + '/src/sim/pitch.js');
const T = [], K = []; let games = 0;
for (const s of seeds.split(',')) {
  const m = createMatch({ seed: +s, pitch: PITCHES[v], human: false, aiCoach: false, level: 8 }); let last = null; games++;
  for (let i = 0; i < 60 * 900 && m.phase !== 'end'; i++) { stepMatch(m, undefined, 1 / 60); const e = m.events.find((x) => x.type === 'pass' && m.keeperRelease?.id === x.playerId); m.events.length = 0; const r = m.keeperRelease;
    if (r && r.time !== last) { last = r.time; const p = m.players.find((q) => q.id === r.id), g = m.players.find((q) => q.id === e?.targetId), b = m.ball; (r.lofted ? K : T).push({ d: g ? Math.hypot(g.pos.x - p.pos.x, g.pos.z - p.pos.z) : NaN, v: Math.hypot(b.vel.x, b.vel.z), vy: b.vel.y, y: b.pos.y }); } }
}
const pc = (L, k, w) => { const y = L.map((x) => x[k]).filter((x) => !isNaN(x)).sort((a, b) => a - b); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))].toFixed(1) : '-'; }, z = (L) => ['d', 'v', 'vy', 'y'].map((k) => `${k} ${pc(L, k, 0.1)}/${pc(L, k, 0.5)}/${pc(L, k, 0.9)}`).join(' · ');
console.log(v, games, 'Spiele · Abwürfe je Spiel', (T.length / games).toFixed(1), z(T), '\n   Abschläge aus der Hand je Spiel', (K.length / games).toFixed(1), z(K));
