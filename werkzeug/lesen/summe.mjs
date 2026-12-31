// summe.mjs <dir>: Prüfsumme über 2 Großfeldspiele mit SET (zum Vergleich zweier Fassungen)
import { createHash } from 'node:crypto'; const dir = process.argv[2], I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error(s); o[ks.at(-1)] = JSON.parse(v); }
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), h = createHash('md5');
for (const seed of [5, 6]) { const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false }); let k = 0; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (++k % 30 === 0) h.update(JSON.stringify([m.ball.pos, m.players.map((p) => p.pos)])); } h.update(String(m.score)); }
console.log(h.digest('hex'));
