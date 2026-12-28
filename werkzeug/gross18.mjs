// gross18.mjs <dir>: Machbarkeit: 1. Liga mit 18 bzw. 20 Vereinen (Probe-Vereine) – Kader, Spielstandgröße, Rechenzeit je Spieltag.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), K = await import(`file://${d}/src/career/clubs.js`), M = await import(`file://${d}/src/career/clubchange.js`);
const pool = (await import(`file://${d}/src/career/career.js`)).getPool?.(); console.log('Pool', pool?.size);
const base = { ...K.EXTRA_CLUBS };
for (const [level, n] of [[2, 14], [5, 16], [8, 18], [12, 18], [10, 20]]) {
  const have = K.LEAGUES[level].clubs.length; const src = K.LEAGUES[level].clubs;
  K.EXTRA_CLUBS[level] = Array.from({ length: n - have }, (_, i) => ({ ...src[i % have], id: `x${level}-${i}`, name: `Probe ${i}` }));
  const c = C.createCareer({ seed: 5, leagueSize: 8 }); const t0 = performance.now();
  try { M.moveTo(c, P.ensureLeagues(c)[level][0].id, level); } catch (e) { console.log(level, n, 'FEHLER', e.message); continue; }
  const t1 = performance.now(); const json = JSON.stringify(c); const r = c.clubs.map((k) => k.squad.length);
  const str = c.clubs.map((k) => k.squad.map((i) => C.playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 11).reduce((s, x) => s + x, 0) / 11).map((x) => Math.round(x)).sort((a, b) => b - a);
  console.log('Stufe', level, 'Vereine', c.clubs.length, 'Spieltage', c.fixtures.length, 'Kader', Math.min(...r), '–', Math.max(...r), 'Spieler', Object.keys(c.players).length, 'Spielstand', Math.round(json.length / 1024), 'KB, Anlegen', Math.round(t1 - t0), 'ms, Stärken', str.join(' '));
  K.EXTRA_CLUBS[level] = base[level];
}
