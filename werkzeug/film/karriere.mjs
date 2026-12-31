// karriere.mjs <Seed> <Runden> <Ziel.json>: englische Demo-Karriere für den Film, durch die echte Simulation gespielt
import fs from 'node:fs';
globalThis.location = { search: '?lang=en' };
const R = '/home/user/sunday-league/src/career/';
const K = await import(R + 'career.js'), S = await import(R + 'sponsors.js'), F = await import(R + 'facilities.js'), E = await import(R + 'events.js'), P = await import(R + 'platz.js');
const seed = +process.argv[2] || 7, rounds = +process.argv[3] || 24, out = process.argv[4] ?? 'karriere.json';
const crest = { shape: 'schild', division: 'balken', symbol: 'wolf', colors: { field: 0xc8202a, second: 0xf4f1e8, third: 0xe0b020, border: 0x1c1c1c, symbol: 0x1c1c1c }, band: false, bandText: 'short', stars: true, overlay: 'keine' };
const kit = { shirt: 0xc8202a, shorts: 0xf4f1e8, socks: 0xc8202a, pattern: 'ringel', second: 0xf4f1e8 };
let c = K.createCareer({ seed, leagueSize: 20, club: { name: 'Riverside Rovers', short: 'RIV', kit }, coach: { first: 'Alex', last: 'Parker', age: 38, relation: 'verheiratet', profession: 'Elektriker', style: 'spielmacher', mode: 'coachOnly', look: { skin: 0xe6b894, hair: 0x4a3222, bald: false, beard: true, halbglatze: false, style: 'short', height: 1, belly: 0.35, boots: 'klassik' }, children: [] } });
const LV = +process.argv[5] || 1;
if (LV > 1) { const PY = await import(R + 'pyramid.js'), M = await import(R + 'clubchange.js'); const L = PY.ensureLeagues(c)[LV]; M.moveTo(c, L[Math.floor(L.length / 2)].id, LV); const h = K.humanClub(c); h.name = 'Riverside Rovers'; h.short = 'RIV'; h.kit = kit; h.crest = crest; c = K.migrateCareer(JSON.parse(JSON.stringify(c))); }
K.humanClub(c).crest = crest;
let n = 0;
while (n++ < rounds) {
  if (K.seasonOver(c)) { K.nextSeason(c); c = K.migrateCareer(JSON.parse(JSON.stringify(c))); continue; }
  const me = K.humanClub(c), w = c.week;
  for (const i of me.squad) if (w?.availability[i] === 'no') K.nudge(c, i);
  (w?.rumors ?? []).forEach((r, i) => { if (me.squad.length < K.maxSquad(c) && r.status === 'open') { K.scoutRumor(c, i); K.recruit(c, i); } });
  for (let i = (c.offers ?? []).length - 1; i >= 0; i--) S.acceptSponsor(c, i);
  try { P.care(c, 'maehen', 'helfer'); P.care(c, 'kreide', 'helfer'); } catch {}
  for (const id of Object.keys(F.FACILITIES)) if (F.canBuild(c, id) && c.cash > F.FACILITIES[id].cost * 1.4) F.build(c, id, 'handwerker');
  const e = w?.event; if (e && e.choice === null) try { E.resolveEvent(c, 0); } catch {}
  if (!w?.breakWeek) for (const f of K.currentFixtures(c)) { const p = K.prepareMatch(c, f, { duration: 240 }); K.simulateSync(p); K.recordResult(c, f, p); }
  K.finishRound(c);
  c = K.migrateCareer(JSON.parse(JSON.stringify(c)));
}
const t = K.table(c), pos = t.findIndex((r) => (r.id ?? r.club?.id) === K.humanClub(c).id) + 1;
console.log('seed', seed, 'Liga', c.level, 'Saison', c.season, 'Runde', c.round, 'Platz', pos, 'Kasse', Math.round(c.cash), 'Kader', K.humanClub(c).squad.length, 'KB', Math.round(JSON.stringify(c).length / 1024), 'Ort', K.humanClub(c).venue, 'Verlauf', JSON.stringify(c.history.map((h) => h.pos)));
fs.writeFileSync(out, JSON.stringify(c));
