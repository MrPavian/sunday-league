// ausfrist.mjs <Repo> <Platz> [Spiele]: Wann (s nach dem Toraus) sind Schütze und Ball am Punkt, wann hebt der Torwart den Ball auf? Vergleich mit der Schätzung aus der Aufstellung.
const [repo, v, games = '6'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), P = await import(`${repo}/src/sim/pitch.js`);
const pitch = P.PITCHES[v] ?? P.BUND_PITCHES[v], r = { goalkick: [], corner: [] };
for (let s = 1; s <= +games; s++) {
  const m = createMatch({ seed: s, pitch, human: false }); let cur = null;
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) {
    stepMatch(m, undefined, 1 / 60); const out = m.events.find((e) => e.type === 'out' && e.restart !== 'throwin'); m.events.length = 0;
    if (out && m.phase === 'setpiece') { const L = m.setPiece.lineup, w = L.men.find((q) => q.id === m.setPiece.takerId); cur = { L, k: out.restart, est: w ? w.d / w.v : 0, d: Math.hypot(L.ball.x - m.ball.pos.x, L.ball.z - m.ball.pos.z), least: L.least }; }
    if (cur && !cur.ball && Math.hypot(cur.L.ball.x - m.ball.pos.x, cur.L.ball.z - m.ball.pos.z) < 0.05) cur.ball = cur.L.t;
    if (cur && !cur.way) { const w = cur.L.men.find((q) => q.id === m.setPiece?.takerId); if (!w || w.there) cur.way = cur.L.t; }
    if (cur && ((cur.k === 'goalkick' && cur.L.up > 0) || cur.L.done)) { r[cur.k].push([cur.L.t, cur.ball, cur.way, cur.est, cur.least, cur.d]); cur = null; }
  }
}
const q = (a, p) => (a = [...a].sort((x, y) => x - y))[Math.min(a.length - 1, Math.floor(p * a.length))]?.toFixed(1);
for (const [k, a] of Object.entries(r)) if (a.length) console.log(v.padEnd(11), k.padEnd(8), 'n', a.length, ...['Ende', 'Ball da', 'Schütze da', 'Weg/Tempo', 'least', 'Ballweg m'].map((n, j) => `| ${n} ${[0.05, 0.5, 0.95].map((p) => q(a.map((x) => x[j] ?? 0), p)).join('/')}`));
