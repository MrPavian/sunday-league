// Läuft jemand auf der Stelle (Tempo > 0,5 m/s, aber kein Weg)? Zählt Bilder je Phase in der Simulation. node aufderstelle.mjs <Repo> <venue> <seeds a-b> [Sekunden]
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const [repo, venue, seeds, sek = '480'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(resolve(repo, 'src', f)));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), [a, b] = seeds.split('-').map(Number), out = {};
for (let seed = a; seed <= (b || a); seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false }), S = new Map();
  for (let n = 0; n < +sek * 60 && m.phase !== 'ended'; n++) {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0;
    for (const [k, p] of [['Schiri', m.referee], ...m.players.map((p) => [`Spieler ${p.mood ?? '-'}`, p])]) { if (!p) continue; const q = S.get(p), v = Math.hypot(p.vel.x, p.vel.z), o = (out[`${k} ${m.phase}`] ??= { n: 0, s: 0, v: 0 }); o.n++; if (q && v > 0.5 && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) * 60 < v * 0.3) o.s++, (o.v += v); S.set(p, { x: p.pos.x, z: p.pos.z }); }
  } }
console.log(venue, seeds); for (const [k, o] of Object.entries(out).sort()) if (o.s) console.log(`  ${k}: ${o.s} von ${o.n} Bildern (${((100 * o.s) / o.n).toFixed(1)} %), im Mittel ${(o.v / o.s).toFixed(1)} m/s`);
