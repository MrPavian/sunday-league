// Wie hoch liegt der Ball beim Abspiel? node hochball.mjs <Repo> <Platz> <Seed>
const [repo, venue, seed] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(repo + '/src/sim/match.js'), { PITCHES } = await import(repo + '/src/sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, duration: 240 });
const h = { pass: [], shot: [] }; let y = 0, k = {};
while (m.phase !== 'ended') { y = m.ball.pos.y; const held = m.ball.holder; m.events.length = 0; stepMatch(m, undefined, 1 / 60);
  for (const e of m.events) if (h[e.type] && !held) { h[e.type].push(y); if (y > 0.7) { const p = m.players.find((q) => q.id === e.playerId); const s = `${e.type} ${p?.role === 'gk' ? 'TW' : 'Feld'} ${e.volley ? 'volley' : e.acro ? 'acro' : e.lofted ? 'hoch' : 'flach'} ${p?.kickSurf ?? '-'} y=${y < 1 ? '0.7-1.0' : y < 1.4 ? '1.0-1.4' : '>1.4'}`; k[s] = (k[s] ?? 0) + 1; } } }
for (const t of ['pass', 'shot']) console.log(venue, seed, t, h[t].length, 'über 0,7 m:', h[t].filter((v) => v > 0.7).length, '0,35–0,7:', h[t].filter((v) => v > 0.35 && v <= 0.7).length);
console.log(JSON.stringify(k));
