// Größe und Zeit des Spielstands über mehrere Saisons mit echten Ligagrößen; Ergebnisse gewürfelt über das Schnellmodell des Spiels
const R = process.argv[2]; globalThis.localStorage = undefined; const C = await import(R + '/src/career/career.js'); const Q = await import(R + '/src/career/quickmatch.js'); const names = Object.keys(Q).filter((k) => typeof Q[k] === 'function');
const c = C.createCareer({ seed: +process.argv[3], leagueSize: 10 }); c.level = 1; console.log('Funktionen', names.join(','));
const kb = () => { const t = performance.now(); const s = JSON.stringify(c); const a = performance.now(); JSON.parse(s); return [(s.length / 1024).toFixed(0) + ' KB', 'schreiben ' + (a - t).toFixed(1) + ' ms', 'lesen ' + (performance.now() - a).toFixed(1) + ' ms']; };
const N = +process.argv[4]; const t0 = performance.now(); let weekMax = 0, weeks = 0, wsum = 0;
for (let s = 0; s < N && performance.now() - t0 < 80000; s++) {
  C.startWeek(c);
  while (!C.seasonOver(c)) { for (const f of C.currentFixtures(c)) { const p = C.prepareMatch(c, f, { duration: 60 }); Q.quickMatch ? Q.quickMatch(p) : Q.playQuick ? Q.playQuick(c, p) : 0; C.recordResult(c, f, p); } const a = performance.now(); C.finishRound(c); const d = performance.now() - a; weekMax = Math.max(weekMax, d); weeks++; wsum += d; }
  console.log('Saison', c.season, 'Liga', c.level, 'Vereine', c.clubs.length, ...kb()); const big = Object.entries(c).map(([k, v]) => [k, JSON.stringify(v)?.length ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} ${(n / 1024).toFixed(0)}`); if (s === N - 1 || s === 0) console.log('   größte Teile KB:', big.join(', ')); C.nextSeason(c);
}
console.log('Wochenwechsel Mittel', (wsum / weeks).toFixed(1), 'ms, höchstens', weekMax.toFixed(0), 'ms');
