// altbau.mjs <Ordner einer alten Version> <Kürzel> <Ausgabeordner>: legt dort eine Karriere an und schreibt Spielstände an sechs Stellen (frisch, erste Woche, Saisonmitte, Saisonende, zweite Saison, vierte Saison).
import { writeFileSync } from 'node:fs';
const [dir, name, aus] = process.argv.slice(2), C = await import(`file://${dir}/src/career/career.js`);
let ev = null; try { ev = await import(`file://${dir}/src/career/events.js`); } catch {}
let c = C.createCareer({ seed: 4711, club: { name: 'FC Testheim', short: 'FCT' }, coach: C.createCareer.toString().includes('coach') ? { first: 'Uwe', last: 'Brandt', age: 38, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [] } : null });
const info = {}, punkte = () => { try { return C.table(c).map((r) => r.points ?? r.pts ?? null); } catch { return null; } };
const schreib = (wo) => { info[wo] = { season: c.season ?? 1, round: c.round, name: C.humanClub(c).name, squad: C.humanClub(c).squad.length, cash: c.cash ?? null, punkte: punkte(), history: (c.history ?? []).length }; writeFileSync(`${aus}/${name}-${wo}.json`, JSON.stringify({ game: 'sunday-league', version: C.SAVE_VERSION, career: c })); };
schreib('frisch');
const runde = () => {
  if (!c.week && C.startWeek) C.startWeek(c);
  const e = c.week?.event; if (e && e.choice === null && ev?.resolveEvent) try { ev.resolveEvent(c, 0); } catch {}
  for (const f of C.currentFixtures(c)) { const p = C.prepareMatch(c, f, { duration: 60 }); C.simulateSync(p); C.recordResult(c, f, p); }
  C.finishRound(c); if (C.migrateCareer) c = C.migrateCareer(JSON.parse(JSON.stringify(c)));
};
for (let s = 1; s <= (C.nextSeason ? 4 : 1); s++) {
  const mitte = Math.floor(c.fixtures.length / 2);
  while (!C.seasonOver(c)) { runde(); if (s === 1 && c.round === 1) schreib('woche'); if (s === 1 && c.round === mitte) schreib('mitte'); if (s === 4 && c.round === mitte) { schreib('saison4'); break; } }
  if (s === 1) schreib('ende');
  if (s === 4 || !C.nextSeason) break;
  C.nextSeason(c); if (s === 1) schreib('saison2');
}
writeFileSync(`${aus}/${name}.info`, JSON.stringify(info)); console.log(name, 'ok', Object.keys(info).join(' '));
