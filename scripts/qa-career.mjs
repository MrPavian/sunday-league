// Balancing & Simulation QA, Phase 7 (docs/BALANCING-QA-AUFTRAG.md): Wirtschaft und Spielerentwicklung über viele Saisons. Nur
// Messung, ändert keinen Spielcode. Karriere ohne Eingriffe wie scripts/qa-league.mjs (der Verein des Menschen spielt wie ein
// CPU-Verein: keine Aufstellung, keine Käufe, kein Ausbau, Ereignisse bleiben unbeantwortet), Spiele verkürzt wie
// scripts/longrun.mjs (duration 240), Speichern und Laden je Spieltag wie longrun.
// Je Saison eine JSON-Zeile: eigener Kader (Alter, Stärke, Einsätze, Verletzungen der Saison), Karriereenden mit Alter, Kasse
// (Anfang, Tiefststand, Ende) und Buchungen nach Art, Stärke der CPU-Kader, Marktpreise (transfers.js priceOf) in der Wechselperiode.
//   node scripts/qa-career.mjs <out.jsonl> [Saisons=12] [seed=11] [--start=Liga]
// --start=L: Karriere in Liga L setzen wie scripts/qa-league.mjs liftTo (dort beschrieben); die erste Saison ist dann künstlich.
import { writeFileSync, appendFileSync } from 'node:fs';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, nextSeason, playerOf, prepareMatch, recordResult, seasonOver, simulateSync, table } from '../src/career/career.js';
import * as TF from '../src/career/transfers.js';
import { startCash } from '../src/career/clubchange.js';
import { facilities } from '../src/career/facilities.js';
import { SAMPLE } from '../src/intel/sample.js';

const [out, seasonsArg, seedArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const START = Number(process.argv.find((a) => a.startsWith('--start='))?.split('=')[1]) || 1;
if (!out) throw new Error('Aufruf: node scripts/qa-career.mjs <out.jsonl> [Saisons] [seed]');
const SEASONS = +seasonsArg || 12, SEED = +seedArg || 11;
SAMPLE.on = false;
writeFileSync(out, '');
const put = (o) => appendFileSync(out, JSON.stringify(o) + '\n');
// Buchungsarten: dieselbe Zuordnung wie scripts/longrun.mjs (cat), dort unverändert übernommen.
const cat = (t) => /Ausbildungsentschädigung|Training compensation|Handgeld|Signing-on|Leihe:|Loan:/.test(t) ? 'transfer' : /Getränke|Drinks/.test(t) ? 'getraenke' : /Mitglied|Membership/.test(t) ? 'beitraege' : /\((Trikot|Ärmel|Bande|Ball|Shirt|Sleeve|Board)/.test(t) ? 'sponsoren' : /Strafen|Fines/.test(t) ? 'strafen' : /Schiri|Referee|Platzmiete|Pitch rent/.test(t) ? 'schiri+platz' : /Bonus|Prämie/i.test(t) ? 'praemien' : /Handwerker|Material|builders|Kauf des|Langzeitpacht|Grundsteuer|Platzpflege|Platzvermietung|Pitch care|Pitch hire|purchase|long-term|Property tax/.test(t) ? 'ausbau' : /Vereinsfest|club festival/i.test(t) ? 'fest' : /Sommerturnier|summer tournament|Theke beim Sommer|Bar at the summer/i.test(t) ? 'turnier' : /Nebenkosten|running/.test(t) ? 'nebenkosten' : /Bierkasse|beer kitty|Meisterfass|champions. keg|Gründung Alte Herren|Old boys founded/.test(t) ? 'altherren' : /Fahrgeld|Travel money/.test(t) ? 'fahrgeld' : /Spielbetrieb|Running the team/.test(t) ? 'spielbetrieb' : /Auswärts|Away trip/.test(t) ? 'auswaerts' : /Fahrt|trip/i.test(t) ? 'fahrt' : /Pauschale|Allowance/.test(t) ? 'ehrenamt' : /Aufwandsentschädigung|Expenses for/.test(t) ? 'ae' : 'sonstiges';
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const top = (c, club, n = 11) => mean(club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, n));

// Wie scripts/qa-league.mjs liftTo (unverändert übernommen).
function liftTo(c, level) {
  c.level = level - 1;
  c.cash = 1e8;
  for (const id of ['stadion', 'flutlicht', 'drittliga', 'flutlicht800', 'arena', 'rasenheizung', 'flutlicht1200', 'sitzplatz8000', 'flutlicht1800']) facilities(c).built[id] = 1;
  const me = humanClub(c).id;
  while (!seasonOver(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= f.home === me ? { home: 2, away: 0 } : f.away === me ? { home: 0, away: 2 } : { home: 1, away: 1 };
    finishRound(c);
  }
  nextSeason(c);
  const top11 = (club) => { const r = club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 11); return r.reduce((s, x) => s + x, 0) / r.length; };
  const sorted = c.clubs.filter((x) => !x.human).sort((a, b) => top11(b) - top11(a));
  const mid = sorted[Math.floor(sorted.length / 2)];
  const mine = humanClub(c);
  const keep = mine.squad.filter((i) => i === c.coach?.idx);
  const swap = mid.squad;
  mid.squad = mine.squad.filter((i) => i !== c.coach?.idx);
  mine.squad = [...swap, ...keep];
  for (const idx of mine.squad) if (c.players[idx]) delete c.players[idx].contract;
  c.cash = startCash(c.level);
  if (c.board) Object.assign(c.board, { trust: 60, warned: false, ultimatum: null, losses: 0, fired: null });
}
let c = createCareer({ seed: SEED, leagueSize: 8 });
if (START > 1) { liftTo(c, START); if (c.level !== START) throw new Error(`Liga ${c.level} statt ${START}`); c = migrateCareer(JSON.parse(JSON.stringify(c))); }
const t0 = performance.now();
for (let s = 0; s < SEASONS; s++) {
  const cash0 = c.cash, start = {}, book = {};
  for (const i of humanClub(c).squad) start[i] = { age: playerOf(c, i).age, rating: playerOf(c, i).rating };
  let minCash = c.cash, injuries = [], prices = null;
  while (!seasonOver(c)) {
    if (!prices && TF.windowInfo(c).kind) { // Marktpreise einmal je Saison, zu Beginn der ersten offenen Wechselperiode
      prices = TF.marketList(c, { sort: 'rating' }).slice(0, 40).map((r) => [r.p.age, r.p.rating, TF.priceOf(c, r.idx)]);
    }
    const inj0 = Object.fromEntries(humanClub(c).squad.map((i) => [i, c.players[i]?.injury ? 1 : 0]));
    const last = c.ledger.length ? c.ledger[c.ledger.length - 1] : null; // Kassenbuch hält nur 60 Einträge (finances.js): je Spieltag zählen wie longrun
    for (const f of currentFixtures(c)) { const p = prepareMatch(c, f, { duration: 240 }); simulateSync(p); recordResult(c, f, p); }
    for (const i of humanClub(c).squad) { const r = c.players[i]; if (r?.injury && !inj0[i]) injuries.push([playerOf(c, i).age, r.injury.weeks ?? r.injuryWeeks ?? null]); }
    minCash = Math.min(minCash, c.cash);
    finishRound(c);
    for (let j = last ? c.ledger.lastIndexOf(last) + 1 : 0; j < c.ledger.length; j++) { const e = c.ledger[j]; const k = cat(e.text); book[k] = Math.round((book[k] ?? 0) + e.amount); }
    c = migrateCareer(JSON.parse(JSON.stringify(c)));
  }
  const me = humanClub(c);
  const pos = table(c).findIndex((r) => r.club.human) + 1;
  const squad = me.squad.map((i) => ({ idx: i, age: playerOf(c, i).age, rating: playerOf(c, i).rating, apps: c.players[i]?.apps ?? 0, was: start[i] ?? null }));
  const cpu = c.clubs.filter((x) => !x.human).map((x) => Math.round(top(c, x)));
  const level = c.level;
  const res = nextSeason(c);
  const after = Object.fromEntries(humanClub(c).squad.map((i) => [i, { age: playerOf(c, i).age, rating: playerOf(c, i).rating }]));
  put({ k: 's', seed: SEED, start: START, season: c.season - 1, lv: level, pos, cash0: Math.round(cash0), minCash: Math.round(minCash), cash1: Math.round(c.cash), book, me: Math.round(top(c, me)), cpu,
    squad, after, injuries, retired: (res?.retired ?? []).map((r) => r.age), promoted: !!res?.promoted, relegated: !!res?.relegated, prices });
}
put({ k: 'end', seed: SEED, seasons: SEASONS, ms: Math.round(performance.now() - t0) });
