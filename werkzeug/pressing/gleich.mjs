// gleich.mjs <dir>: Prüfsumme über 2 Spiele Großfeld + 1 Park (Schalter aus = bitgleich?)
import crypto from 'node:crypto'; const I = (p) => import(`file://${process.argv[2]}/src/${p}`); const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'); const h = crypto.createHash('md5');
for (const [k, s] of [['grossfeld', 7], ['grossfeld', 8], ['park', 9]]) { const m = createMatch({ seed: s, pitch: PITCHES[k], human: false, aiCoach: true }); let i = 0; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (++i % 60 === 0) h.update(JSON.stringify(m.players.map((p) => p.pos))); } h.update(String(m.score)); }
console.log(h.digest('hex'));
