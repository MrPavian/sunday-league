// Rechenzeit der Gesten je Simulationsschritt (µs). node gestenzeit.mjs <Repo> <venue> [Sekunden]
import { pathToFileURL } from 'node:url'; const [R, venue, S = '120'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { createTalk } = await imp('render/talk.js');
const m = createMatch({ seed: 1, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), k = createTalk(); let t = 0, max = 0, n = 0;
for (let i = 0; i < +S * 60; i++) { stepMatch(m, undefined, 1 / 60); const a = performance.now(); k.feed(m, () => 5); const d = performance.now() - a; if (i > 600) (t += d), n++, (max = Math.max(max, d)); m.events.length = 0; }
console.log(`${venue}: ${((t / n) * 1000).toFixed(1)} µs je Schritt im Mittel, höchstens ${(max * 1000).toFixed(0)} µs`);
