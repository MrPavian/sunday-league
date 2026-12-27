// spielstaende.mjs <Ordner> <Ausgabe> <Startwert> [Stand.json zum Weiterspielen]: gewachsene Karriere durch alle Ligen (Ergebnisse gesetzt, Rest echt: Ereignisse, Kader, Sponsoren, Ausbau, Alte Herren, Frauen). Je Liga ein Stand mitten in der Saison.
import { readFileSync, writeFileSync } from 'node:fs';
if (process.env.SPRACHE) globalThis.location = { search: '?lang=' + process.env.SPRACHE }; // vor dem Laden der Module
const [dir, aus, seed, ab] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const C = await I('career/career.js'), { resolveEvent } = await I('career/events.js'), { acceptSponsor } = await I('career/sponsors.js'), { build, canBuild, FACILITIES } = await I('career/facilities.js'), OB = await I('career/oldboys.js'), W = await I('career/women.js'), { createRng } = await I('core/rng.js');
const rng = createRng(+seed), fehler = [], gesehen = new Set();
let c = C.createCareer({ seed: +seed, coach: { first: 'Erika', last: 'Brandtner', age: 41, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [] } });
if (ab) { c = C.importCareer(readFileSync(ab, 'utf8')); gesehen.add(c.level); }
const { licenseNeeds } = await I('career/license.js');
const T = (wo, f) => { try { return f(); } catch (e) { fehler.push(`${c.season}/${c.round} ${wo}: ${e.message}`); } };
for (let n = 0; n < 20 && !gesehen.has(+process.env.BIS) && !(gesehen.has(12) && c.level === 12 && c.season > (ab ? 13 : 14)); ) {
  if (C.seasonOver(c)) { T('nextSeason', () => C.nextSeason(c)); n++; continue; }
  const e = c.week?.event; if (e && e.choice === null) T('Ereignis ' + e.id, () => resolveEvent(c, rng.int(0, e.options.length - 1)));
  T('Gerüchte', () => (c.week?.rumors ?? []).forEach((r, i) => { if (r.status === 'open' && C.humanClub(c).squad.length < C.maxSquad(c)) { C.scoutRumor(c, i); C.recruit(c, i); } }));
  T('Sponsor', () => { for (let i = (c.offers ?? []).length - 1; i >= 0; i--) acceptSponsor(c, i); });
  T('Ausbau', () => { for (const id of Object.keys(FACILITIES)) if (canBuild(c, id) && c.cash > FACILITIES[id].cost * 1.4) build(c, id, 'handwerker'); });
  if (c.level >= 8) T('Zulassung', () => { for (const n of licenseNeeds(c, c.level + 1)) if (!n.ok) { for (const f of n.fac ?? []) c.facilities.built[f] ??= c.season; if (n.id === 'geld') c.cash += 500000; } }); // der Bot kauft kein Grundstück: Auflagen gelten als erfüllt
  if (c.season >= 3 && !OB.founded(c)) T('Alte Herren', () => OB.foundCheck(c).ok && OB.found(c));
  if (c.season >= 4 && W.found && !(W.founded?.(c))) T('Frauen', () => (W.foundCheck?.(c)?.ok ?? true) && W.found(c));
  if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) if (!f.result) { const h = C.clubById(c, f.home).human, a = C.clubById(c, f.away).human, q = () => rng.int(0, 3); const win = rng.chance(0.85); f.result = h ? (win ? { home: 1 + q(), away: 0 } : { home: q(), away: q() }) : a ? (win ? { home: 0, away: 1 + q() } : { home: q(), away: q() }) : { home: q(), away: q() }; }
  T('finishRound', () => C.finishRound(c));
  if (c.round === 4 && !gesehen.has(c.level)) { gesehen.add(c.level); writeFileSync(`${aus}/L${c.level}.json`, JSON.stringify(c)); console.log('Liga', c.level, 'Saison', c.season, 'Kader', C.humanClub(c).squad.length, 'Kasse', Math.round(c.cash), 'KB', Math.round(JSON.stringify(c).length / 1024)); }
}
writeFileSync(`${aus}/spaet.json`, JSON.stringify(c)); console.log('spät: Saison', c.season, 'Liga', c.level, 'Fehler', fehler.length, [...new Set(fehler)].slice(0, 6));
