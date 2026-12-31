const [repo, told, seed = '11', venue = 'grossfeld'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { TASKS, starOf } = await import(repo + '/src/sim/tasks.js'); TASKS.on = true;
const { setOrder } = await import(repo + '/src/sim/plan.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false });
if (told === '1') setOrder(m, 0, 'watch', 'star');
const g = {}, who = {}; let ch = 0, lw = null, dn = 0, ds = 0;
for (let i = 0; i < 60 * 200; i++) {
  stepMatch(m, undefined, 1 / 60); if (i % 30 || m.phase !== 'play' || m.lastTouchTeam !== 1) continue;
  const s = starOf(m, 1), d = Math.min(...m.players.filter((p) => p.team === 0 && p.role !== 'gk').map((p) => Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z)));
  const w = m.watch?.[0].man, wp = m.players.find((p) => p.id === w); if (w !== lw) (ch++, lw = w);
  if (wp) (dn++, ds += Math.hypot(wp.pos.x - s.pos.x, wp.pos.z - s.pos.z)); who[w] = (who[w] ?? 0) + 1;
  const k = Math.floor((s.pos.x * (m.players.find((p) => p.team === 0 && p.role === 'gk').pos.x > 0 ? 1 : -1) / m.pitch.halfLength + 1) * 2) + (m.ball.lastTouch === s.id ? 'B' : ''); (g[k] ??= []).push(d);
}
console.log('Spielhälften-Viertel (0 = ihr Tor … 3 = unser Tor, B = hat den Ball): ', Object.entries(g).map(([k, v]) => `${k}: ${(v.reduce((a, b) => a + b) / v.length).toFixed(1)} m (${v.length})`).join(', '), '| Bewacher Ø', (ds / dn).toFixed(1), 'Wechsel', ch, JSON.stringify(who));
