// ligadauer.mjs <dir> <Seeds> <Saisons> [Verband]: Dauerprobe der Ligagrößen mit Schnellergebnissen; meldet jede falsche Vereinszahl.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, seeds, seasons, verband] = process.argv;
const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), R = await import(`file://${d}/src/career/realleagues.js`), M = await import(`file://${d}/src/career/clubchange.js`);
const hash = (x) => { x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
let bad = 0, log = [], tSeason = 0, nSeason = 0, maxSave = 0; const seen = { up: 0, down: 0, play: 0, moves: 0, grow: 0, shrink: 0 };
const check = (c, what) => {
  const L = P.ensureLeagues(c), real = R.isReal(c), all = Object.values(L).flat().map((x) => x.id); const err = [];
  for (let l = 1; l <= 12; l++) { const want = real ? R.REAL_RULES[l].size - (l === c.level ? 1 : 0) : 5; if (L[l].length !== want) err.push(`Stufe ${l}: ${L[l].length} statt ${want}`); }
  const n = real ? R.REAL_RULES[c.level].size : c.leagueSize; if (c.clubs.length !== n) err.push(`eigene Liga ${c.clubs.length} statt ${n}`);
  if (new Set(all).size !== all.length) err.push('doppelte Vereine ' + all.filter((x, i) => all.indexOf(x) !== i).slice(0, 4));
  const names = [...Object.values(L).flat(), C.humanClub(c)].map((x) => x.name); const dn = names.filter((x, i) => names.indexOf(x) !== i); if (real && dn.length) err.push('doppelte Namen ' + dn.slice(0, 3));
  const sh = c.clubs.map((x) => x.short); if (new Set(sh).size !== sh.length) seen.short = (seen.short ?? 0) + 1;
  if (c.fixtures.length !== 2 * (n - 1)) err.push(`Spieltage ${c.fixtures.length}`);
  for (const k of c.clubs) if (k.squad.length < 5 || k.squad.some((i) => !c.players[i])) err.push('Kader ' + k.name);
  if (err.length) { bad++; log.push(`Seed ${c.seed} Saison ${c.season} Stufe ${c.level} (${what}): ${err.slice(0, 5).join('; ')}`); }
};
for (let s = 1; s <= +seeds; s++) {
  const c = C.createCareer({ seed: s * 37, leagueSize: s % 4 === 0 ? 8 : 20 }); if (verband) C.setVerband(c, verband); let size = c.leagueSize; check(c, 'Start');
  for (let y = 0; y < +seasons; y++) {
    const me = C.humanClub(c).id, form = hash(s * 1000 + y); // mal oben, mal unten
    while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) { const h = hash(s * 99991 + y * 7919 + c.round * 131 + [...f.home].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7)); let r = { home: Math.floor(h * 4), away: Math.floor((h * 97 % 1) * 3) }; if (f.home === me || f.away === me) { const win = hash(h * 1e9 | 0) < form ; r = (f.home === me) === win ? { home: 2, away: 0 } : { home: 0, away: 2 }; } f.result ??= r; } C.finishRound(c); if (c.week?.breakWeek) C.finishRound(c); }
    const lv = c.level, t0 = performance.now(); const rel = c.relegation?.season; if (y % 6 === 4) { c.nextLeagueSize = size === 20 ? 8 : 20; }
    const sum = C.nextSeason(c); tSeason += performance.now() - t0; nSeason++; if (c.level > lv) seen.up++; if (c.level < lv) seen.down++; if (c.relegation?.season === c.season - 1) seen.play++;
    if (c.leagueSize !== size) { seen[c.leagueSize === 20 ? 'grow' : 'shrink']++; size = c.leagueSize; } check(c, 'neue Saison');
    if (y % 3 === 2) { const to = 1 + Math.floor(hash(s * 17 + y) * 12); const def = P.ensureLeagues(c)[to].find((x) => x.id !== C.humanClub(c).id); if (to !== c.level && M.moveTo(c, def.id, to)) { seen.moves++; check(c, `Wechsel nach Stufe ${to}`); } }
    maxSave = Math.max(maxSave, JSON.stringify(c).length);
  }
}
console.log(verband ?? 'ohne Verband', 'Saisons', nSeason, 'Fehler', bad, JSON.stringify(seen), 'Saisonwechsel', Math.round(tSeason / nSeason), 'ms, größter Spielstand', Math.round(maxSave / 1024), 'KB'); console.log(log.slice(0, 12).join('\n'));
