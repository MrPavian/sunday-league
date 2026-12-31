// natbilanz.mjs <dir> <seedVon> <seedBis> <Saisons>: Punkte je Spiel eines trainierten Landes je Saison und Stärkestufe (Schnellmodell, eigene Liga ohne echte Spiele).
const [dir, a, z, S = '4'] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const C = await import(`file://${dir}/src/career/career.js`), { NATIONS } = await import(`file://${dir}/src/data/nations.js`), N = await import(`file://${dir}/src/career/nationalteams.js`), K = await import(`file://${dir}/src/career/natcoach.js`);
const next = C.startNextSeason ?? C.nextSeason ?? C.newSeason;
for (let seed = +a; seed <= +z; seed++) for (const tier of [1, 2, 3, 4, 5]) {
  const list = Object.keys(NATIONS).filter((n) => NATIONS[n].tier === tier), c = C.createCareer({ seed }); c.level = 12; c.pro = true;
  c.natOffer = { nid: list[seed % list.length], season: 1, rep: 99 }; K.acceptNatCoach(c);
  for (let s = 0; s < +S; s++) {
    const t0 = Date.now(); while (!C.seasonOver(c)) { if (Date.now() - t0 > 15000) { console.error('LANGSAM', seed, tier, s, c.round, c.fixtures.length, c.week?.breakWeek, c.level); process.exit(4); } for (let g = 0; N.nextOwnMatch(c); g++) { if (g > 60) { const x = N.nextOwnMatch(c); console.error('KREIS', seed, tier, s, c.round, c.week?.breakWeek, x.t.id ?? x.t.key, x.t.year, x.t.isQuali, x.t.step, JSON.stringify(x.m)); process.exit(3); } N.quickOwnMatch(c); } const me = C.humanClub(c).id; for (const f of c.fixtures[c.round]) f.result ??= f.home === me ? { home: 2, away: 0 } : f.away === me ? { home: 0, away: 2 } : { home: 1, away: 1 }; C.finishRound(c); }
    c.level = 12; next(c); c.level = 12; c.pro = true;
    const y = c.natCoach?.year; if (y && y.w + y.d + y.l) console.log(tier, y.w, y.d, y.l); if (c.natCoach) c.natCoach.year = { w: 0, d: 0, l: 0 };
  }
}
