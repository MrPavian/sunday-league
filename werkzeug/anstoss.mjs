// anstoss.mjs <Repo> <Spiele> [Platz]: Spiele mit und ohne Zurücktraben nach Toren (LINEUP.goal), gleiche Saat.
import { pathToFileURL } from 'node:url';
const [repo, N = '6', venue = 'grossfeld', from = '900'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const { createMatch, stepMatch } = await at('sim/match.js'), { PITCHES } = await at('sim/pitch.js'), { LINEUP } = await at('sim/lineup.js');
const lateMen = [];
const diff = [], sum = [[], []];
let same = 0, goals = 0, extra = 0, walk = [], jump = [0, 0];
for (let k = 0; k < +N; k++) {
  const out = [];
  for (const on of [false, true]) {
    LINEUP.goal = on;
    const m = createMatch({ seed: +from + k, pitch: PITCHES[venue], human: false });
    let n = 0, t = 0, last = null;
    while (m.phase !== 'ended' && n++ < 60 * 3000) {
      const was = m.phase;
      stepMatch(m, undefined, 1 / 60);
      if (last && was === 'goal') for (const p of m.players) { const q = last.get(p.id); if (q) jump[+on] = Math.max(jump[+on], Math.hypot(p.pos.x - q.x, p.pos.z - q.z)); }
      last = new Map(m.players.map((p) => [p.id, { ...p.pos }]));
      if (t > 9.5 && t < 9.52) for (const w of m.setPiece.lineup.men) if (!w.there) { const p = m.players.find((q) => q.id === w.id); lateMen.push(`${p?.role} ${p?.state} Weg ${w.d.toFixed(0)} m, noch ${Math.hypot(w.x - p.pos.x, w.z - p.pos.z).toFixed(1)} m`); }
      if (m.setPiece?.type === 'kickoff' && m.phase === 'setpiece' && m.setPiece.lineup && !m.setPiece.lineup.done) t += 1 / 60; else if (t) walk.push(t), (t = 0);
      m.events.length = 0;
    }
    out.push({ score: [...m.score].join(':'), n });
  }
  const g = out.map((o) => o.score.split(':').reduce((a, b) => a + +b, 0)); diff.push(g[1] - g[0]); g.forEach((x, i) => sum[i].push(x));
  goals += out[0].score.split(':').reduce((a, b) => a + +b, 0); same += out[0].score === out[1].score; extra += (out[1].n - out[0].n) / 60;
}
console.log(venue, `${same}/${N} Spiele gleich, Tore ${goals}, länger ${(extra / +N).toFixed(1)} s je Spiel, Weg nach dem Tor im Mittel ${(walk.reduce((a, b) => a + b, 0) / Math.max(1, walk.length)).toFixed(1)} s, höchstens ${Math.max(0, ...walk).toFixed(1)} s (${walk.length}), größter Sprung ohne ${jump[0].toFixed(1)} m, mit ${jump[1].toFixed(2)} m`);

console.log('nach 9,5 s noch unterwegs:', lateMen.slice(0, 12).join(' | '));
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, se = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)) / a.length);
const share = (a, f) => `${Math.round((100 * a.filter(f).length) / a.length)} %`;
console.log(`Tore ohne ${mean(sum[0]).toFixed(2)}, mit ${mean(sum[1]).toFixed(2)}, Unterschied ${mean(diff).toFixed(2)} ± ${se(diff).toFixed(2)}; torlos/1 Tor ${share(sum[0], (x) => x < 2)} → ${share(sum[1], (x) => x < 2)}, fünf und mehr ${share(sum[0], (x) => x > 4)} → ${share(sum[1], (x) => x > 4)}`);
console.log('Paare', JSON.stringify(sum));
