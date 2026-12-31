// ligaspiele.mjs <dir> <Stufe> <ab Seed> <Spiele> <Ausgabe>: volle Simulation fremder Ligaspiele; je Spiel eine Zeile
// { l, sh, sa, r:[h,a], t:[Torminuten-Anteile], p:[[Rolle, Wertung, Sekundenanteil, Tore, Vorl., Zweik., Paraden, Blocks, Kopfb., Luftl., Fouls, ET, Gelb, Rot, Note], …] }
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
const [, , d, lv, s0, nn, out] = process.argv; const level = +lv; let left = +nn;
const Q = await import(`file://${d}/src/career/quickmatch.js`); const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), M = await import(`file://${d}/src/career/clubchange.js`), K = await import(`file://${d}/src/career/pokal.js`), S = await import(`file://${d}/src/sim/stats.js`), L = await import(`file://${d}/src/career/clubs.js`);
if (existsSync(out)) left -= readFileSync(out, 'utf8').split('\n').filter(Boolean).length; // Neustart: weiter, wo es aufhörte
let skip = +nn - left, seed = +s0; const n = L.LEAGUES[level].format ?? 5;
while (left > 0) {
  const c = C.createCareer({ seed, leagueSize: 8 }); if (level > 1) M.moveTo(c, P.ensureLeagues(c)[level][seed % 5].id, level);
  const rnd = c.fixtures[seed % c.fixtures.length], fs = rnd.filter((f) => !C.clubById(c, f.home).human && !C.clubById(c, f.away).human); seed++;
  for (const f of fs) {
    if (skip > 0) { skip--; continue; } if (left <= 0) break;
    const p = C.prepareMatch(c, f, {}); Q.playQuick(c, p); const m = p.match, g = S.gradePlayers(m); const s = p.humanIsAway ? [m.score[1], m.score[0]] : m.score;
    const ps = [...m.players, ...m.bench[0], ...m.bench[1], ...m.sentOff].filter((q) => (m.stats.players[q.id]?.seconds ?? 0) > 0).map((q) => { const t = m.stats.players[q.id]; return [q.role ?? q.position, Math.round(q.rating), +(t.seconds / m.duration).toFixed(2), t.goals, t.assists, t.tackles, t.saves, t.blocks, t.headers, t.whiffs, t.fouls, t.ownGoals, t.yellow, t.red, g[q.id] ?? null, q.team]; });
    appendFileSync(out, JSON.stringify({ l: level, sh: +K.strength(c, C.clubById(c, f.home), n).toFixed(2), sa: +K.strength(c, C.clubById(c, f.away), n).toFixed(2), r: s, t: m.stats.goals.map((x) => +(x.time / m.duration).toFixed(3)), p: ps }) + '\n'); left--;
  }
}
