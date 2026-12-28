// Wie der Test „genauso weit“: Zeit je Schritt und Platz am Saisonende
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), M = await import(`file://${d}/src/career/clubchange.js`), B = await import(`file://${d}/src/career/pressure.js`);
const me = (c) => C.humanClub(c);
for (const seed of [41, 42, 43]) { const c = C.createCareer({ seed }); const T = {}; const t = (k, f) => { const a = performance.now(); const r = f(); T[k] = Math.round(performance.now() - a); return r; };
  const cpu = c.clubs.filter((x) => !x.human).map((x) => x.id); const order = [me(c).id, ...cpu]; const rank = Object.fromEntries(order.map((id, i) => [id, i]));
  while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= rank[f.home] < rank[f.away] ? { home: 2, away: 0 } : { home: 0, away: 2 }; C.finishRound(c); }
  t('auf', () => C.nextSeason(c));
  while (c.round < 0.4 * c.fixtures.length) { for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 }; C.finishRound(c); }
  B.board(c).fired = { season: c.season, round: c.round, reason: 'coach', from: me(c).id, offers: [], away: B.lowerOffers(c) }; const [target] = B.board(c).fired.away;
  t('wechsel', () => M.takeOver(c, target.id)); const n = c.clubs.length;
  while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 }; C.finishRound(c); }
  const pos = C.table(c).findIndex((r) => r.club.human) + 1; t('saisonwechsel', () => C.nextSeason(c)); console.log(seed, `Platz ${pos} von ${n}`, JSON.stringify(T), 'Relegation', c.relegation?.season ?? '–'); }
