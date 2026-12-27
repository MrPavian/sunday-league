// sicher.mjs <dir>: VAR aus = bitgleich (Fingerabdruck), VAR an ohne m.officials.var = bitgleich
import { pathToFileURL } from 'node:url'; import { createHash } from 'node:crypto'; const [dir, an = '0', n = '4'] = process.argv.slice(2); const imp = (f) => import(pathToFileURL(`${dir}/src/sim/${f}`).href);
const { createMatch, stepMatch } = await imp('match.js'), { PITCHES } = await imp('pitch.js'); const h = createHash('md5');
for (let i = 0; i < +n; i++) for (const id of ['grossfeld', 'sportplatz', 'halle']) { const m = createMatch({ seed: 500 + i, pitch: PITCHES[id], human: false, incidents: true }); if (an === '1' && id === 'grossfeld') m.officials.var = true; let k = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (++k % 30 === 0) h.update(JSON.stringify([m.ball.pos, m.score, m.players.map((p) => p.pos)])); } }
console.log(h.digest('hex'));
