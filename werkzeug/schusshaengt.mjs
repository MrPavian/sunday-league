// Wie oft bleibt die Schuss- oder Kopfballbewegung in der Simulation stehen? node schusshaengt.mjs <Repo> <venue> <seeds a-b> [Sekunden]
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const [repo, venue, seeds, sek = '480'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(resolve(repo, f)));
const { createMatch, stepMatch } = await imp('src/sim/match.js'), { PITCHES } = await imp('src/sim/pitch.js'), [a, b] = seeds.split('-').map(Number), out = {}; let tore = 0;
for (let seed = a; seed <= (b || a); seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false }), S = new Map();
  for (let n = 0; n < +sek * 60 && m.phase !== 'ended'; n++) {
    const s = m.score.join(); stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (m.score.join() !== s) tore++;
    for (const p of m.players) for (const f of ['kickAnim', 'headAnim', 'diveAnim', 'jumpAnim', 'punchAnim', 'trickAnim']) { const k = p.id + f, q = S.get(k) ?? { v: 0, n: 0 }; if (p[f] > 0 && p[f] === q.v) { if (++q.n === 12) (out[`${f} ${m.phase} ${p.mood ?? '-'}`] ??= []).push(p[f]); } else (q.n = 0); q.v = p[f] ?? 0; S.set(k, q); }
  } }
console.log(venue, seeds, tore, 'Tore; steht über 0,2 s:', Object.entries(out).map(([k, v]) => `${k} ${v.length}×`).join(', ') || 'nie');
