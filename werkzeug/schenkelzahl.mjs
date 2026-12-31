// Wie oft wird der Ball mit Oberschenkel/Brust angenommen, und wie schnell läuft der Spieler dabei? node schenkelzahl.mjs <Repo> <Platz> <Seed> <Sekunden>
import { pathToFileURL } from 'node:url'; const [R, venue, seed, secs = '150'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false }), v = { schenkel: [], brust: [] }; let own = 0;
for (let i = 0; i < +secs * 60 && m.phase !== 'finished'; i++) { m.events.length = 0; const last = m.ball.lastTouch; stepMatch(m, undefined, 1 / 60);
  for (const e of m.events) if (e.type === 'touch') { const p = m.players.find((q) => q.id === e.playerId), y = m.ball.pos.y; if (p && p.role !== 'gk' && y > 0.55 && y < 1.6) { v[y > 1 ? 'brust' : 'schenkel'].push(Math.hypot(p.vel.x, p.vel.z)); if (last === p.id) own++; } } }
for (const k in v) { const s = v[k].sort((a, b) => a - b); console.log(venue, seed, k, s.length, 'Tempo p25/50/75', [0.25, 0.5, 0.75].map((q) => (s[Math.floor(s.length * q)] ?? 0).toFixed(1)).join(' / '), 'über 4 m/s', s.filter((x) => x > 4).length, k === 'brust' ? `selbst davor berührt ${own}` : ''); }
