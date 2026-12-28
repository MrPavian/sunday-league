// Ereignisse je Minute mit Beispiel. node ereignisse.mjs <Repo> <venue> <Sekunden> [Startwert]
import { pathToFileURL } from 'node:url';
const [R, venue, SEC = '240', seed = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), n = {}, bsp = {}; let t = 0;
while (t < +SEC && m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); t += 1 / 60; for (const e of m.events) { const k = e.type + (e.kind ? ':' + e.kind : ''); n[k] = (n[k] ?? 0) + 1; bsp[k] ??= JSON.stringify(e).slice(0, 170); } m.events.length = 0; }
console.log(`${venue} ${t.toFixed(0)} s`); for (const [k, v] of Object.entries(n).sort((a, b) => b[1] - a[1])) console.log(`${(v / t * 60).toFixed(1).padStart(6)} ${k.padEnd(22)} ${bsp[k]}`);
