// Langzeitlauf des Präsidentenmodus (ROADMAP 90): node praeslang.mjs <Repo> <Bot klug|mittel|schlecht> <Seed> <Startliga> <Saisons> <Ligagröße 20|8|6> [Schwierigkeit] [Ausgabe.json]
// Ganzer Wochenablauf wie im Spiel, alle Spiele (auch das eigene) über das Schnellmodell (quickmatch.js), danach Speichern und Laden.
// klug: wählt die Antwort mit der besten Folge (an einer Kopie geprüft), baut, sobald Geld da ist, stellt den besten Trainer ein.
// mittel: zufällige Antworten, baut mit Polster. schlecht: billigster Trainer, lässt den Schreibtisch liegen, baut nicht.
import { writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, bot, seed, level, seasons, size = '20', diffId = 'normal', out] = process.argv;
const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, M, Q, E, S, B, D, PR, A, T, BU, CO, ST, EX, PL, F, L, R, LE, Di, PZ, SM, AR, K] = await Promise.all(['career', 'pyramid', 'clubchange', 'quickmatch', 'events', 'sponsors', 'pressure', 'desk', 'president', 'assembly', 'coachtalk', 'clubbudget', 'councils', 'stand', 'experts', 'futureplan', 'facilities', 'legacy', 'pressroom', 'deskmatters', 'difficulty', 'platz', 'sponsormeet', 'contracts', 'staff'].map(imp));
const { createRng } = await import(`file://${d}/src/core/rng.js`);
const PE = await imp('personal');
// Geldteile aus PM-04 (F-01, F-06, F-07) einzeln zuschalten: GELD=lohn,grenze,praemie  Kurzfassung als JSON: KURZ=<Datei>
const geld = (process.env.GELD ?? '').split(',');
if (process.env.FRISCH !== undefined && 'fresh' in D.DESK) D.DESK.fresh = process.env.FRISCH === '1'; // frischer Schreibtisch (PM-10)
const tisch = []; // je Woche: [Saison, Liga, offene Anliegen, davon mit Gedächtnis, doppelt in der Saison, Geschichte]
if (geld.includes('lohn')) PR.COACH_WAGE.top = 12;
if (geld.includes('grenze')) (await imp('debt')).CASH_RULE.cap = +(process.env.GRENZE ?? 6);
if (geld.includes('praemie')) (await imp('board')).BOARD_BONUS.scale = true;
if (process.env.AMT) (await imp('succession')).SUCCESSION.office = true; // Nachfolge im Präsidium (PM-01)
const summe = (re) => Math.round(Object.entries(log.geld).filter(([k]) => re.test(k)).reduce((s, [, v]) => s + v, 0));
for (const k of (process.env.AN ?? '').split(',').filter(Boolean)) { if (k === 'annals') (await imp('annals')).ANNALS.on = true; else if (k === 'slim') (await imp('slim')).SLIM.on = true; else if (k === 'known') (await imp('known')).KNOWN.on = true; else if (k === 'balance') (await imp('balance')).BALANCE.on = true; else if (k === 'books') (await imp('books')).BOOKS.on = true; else if (k === 'swing') (await imp('etat')).SWING.on = true; else if (k === 'wear') (await imp('wear')).WEAR.on = true; else D.DESK[k] = true; } // neue Teile einzeln zuschalten
const amtlich = new Map(); const saniert = [], schaden = []; const WE = await imp('wear').catch(() => null); // Sanierungen (PM-11): [Saison, Liga, Ecke, Preis, Zustand]
const ruf = []; // je Saison [Saison, Liga, Ruf, Beinamen] (PM-08)
const treue = {}; // Präsidium (PM-07): je Amt [Saison, Runde, Name, Treue]
const CAB = await imp('cabinet').catch(() => null);
const EL = await imp('election').catch(() => null); // Wahlen (PM-06)
const wahlen = [], kampf = [], zusage = []; // zusage: was für die Wahlversprechen zählt
const ketten = []; // Folgen über Jahre (PM-09): [Saison, Liga, Station, Saison der Entscheidung davor]
const t00 = performance.now();
let c = C.createCareer({ seed: +seed, leagueSize: +size, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 14, sex: 'w' }], mode: 'president' } });
if (+level > 1) { const list = P.ensureLeagues(c)[+level]; M.moveTo(c, list[Math.floor(list.length / 2)].id, +level); }
Di.setDifficulty(c, diffId);
const rng = createRng(+seed * 3 + 1), errors = [], rows = [], eras = [], coaches = [], counts = {}, tales = {}, firsts = {};
const wahlErg = () => { const r = c.election?.result; const w = wahlen.at(-1); if (r && w && r.season === w.S && w.pct === undefined) Object.assign(w, { pct: r.pct ?? 'Hand', won: r.won, name: r.name }); };
const attempt = (what, f) => { try { return f(); } catch (err) { errors.push(`${what} ${c.season}/${c.round}: ${err.stack.split('\n').slice(0, 3).join(' | ')}`); } };
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const unit = () => LE.price(c, 1);
const value = (k, k0) => (B.trustOf(k) ?? 50) - (B.trustOf(c) ?? 50) + 60 * ((k.mood ?? 0) - (c.mood ?? 0)) + 0.3 * ((k.hired?.happy ?? 0) - (c.hired?.happy ?? 0)) + (k.cash - k0) / unit() * 0.6 + 80 * ((k.desk?.growth?.youth ?? 0) - (c.desk?.growth?.youth ?? 0) + (k.desk?.growth?.team ?? 0) - (c.desk?.growth?.team ?? 0));
const clone = () => JSON.parse(JSON.stringify(c));
function hire() {
  if (c.hired) return;
  const list = PR.coachApplicants(c).filter((x) => PR.canHire(c, x));
  const pick = bot === 'klug' ? [...list].sort((a, b) => b.quality - a.quality)[0] : bot === 'schlecht' ? [...list].sort((a, b) => a.salary - b.salary)[0] : list[rng.int(0, Math.max(0, list.length - 1))];
  if (pick && PR.appointCoach(c, pick).ok) coaches.push({ S: c.season, r: c.round, name: pick.name, q: +pick.quality.toFixed(2), rep: pick.reputation, salary: c.hired.salary });
}
function week() {
  hire();
  for (let i = (c.offers ?? []).length - 1; i >= 0; i--) if (bot !== 'schlecht' || rng.chance(0.5)) S.acceptSponsor(c, i);
  const e = c.week?.event; if (e && e.choice === null) attempt('Ereignis ' + e.id, () => E.resolveEvent(c, rng.int(0, e.options.length - 1)));
  if (c.week?.breakWeek) return;
  // Wahlkampf: klug sucht den größten Gewinn, mittel zufällig, schlecht gar nicht. Danach: klug reicht die Hand.
  if (EL?.electionOn(c)) {
    for (let i = 0; i < 3 && EL.campaignLeft(c) > 0 && bot !== 'schlecht'; i++) {
      const os = EL.campaign(c).filter((o) => !o.off); if (!os.length) break;
      const gain = (o) => { const k = clone(); EL.campaignStep(k, o.id); return EL.rivalOf(k) ? EL.forecast(k) : 99; };
      const o = bot === 'klug' ? [...os].map((x) => [x, gain(x)]).sort((a, b) => b[1] - a[1])[0][0] : rng.pick(os);
      attempt('Wahlkampf', () => EL.campaignStep(c, o.id)); kampf.push(`${c.season} ${o.id}`);
    }
    if (EL.aftermath(c)) attempt('Danach', () => EL.settleRival(c, bot === 'klug' || (bot === 'mittel' && rng.chance(0.5))));
  }
  if (EL?.electionDue(c)) { const r = EL.rivalOf(c); wahlen.splice(0, wahlen.length, ...wahlen.filter((x) => x.S !== c.season), { S: c.season, L: c.level, gegen: r?.why ?? '-', lager: r?.camp, mehr: r?.more?.length, vorher: Math.round(EL.forecast(c)), ohne: (() => { const k = clone(); Object.assign(k.election, { plus: null, soft: false }); return Math.round(EL.forecast(k)); })(), ruf: Math.round(c.standing?.v), rueck: Math.round(B.trustOf(c)), lagerstand: EL.camps(c).map((x) => `${x.id.slice(0, 3)}${Math.round(x.v)}`).join(' ') }); }
  if (c.round === 0 && bot !== 'schlecht') {
    if (A.assemblyDue(c)) {
      const visions = Object.keys(PL.VISIONS).filter((v) => !PL.VISIONS[v].if || PL.VISIONS[v].if(c));
      const oaths = A.oathsFor(c);
      const pick = { fee: 0, oath: rng.pick(oaths), plan: PL.planOf(c) ? null : rng.pick(visions), years: 3 };
      for (const id of Object.keys(A.OFFICES)) { const k = A.candidates(c, id); pick[id] = k.length ? rng.pick(k).kind : null; }
      const r = attempt('Versammlung', () => A.holdAssembly(c, pick)); if (r) log.pct.push(r.pct);
      for (const [id, o] of Object.entries(c.assembly?.offices ?? {})) if (o?.idx != null && !amtlich.has(o.idx)) amtlich.set(o.idx, { ...o, id, S: c.season });
    }
    if (bot === 'klug') for (const pot of ['trainer', 'kader', 'jugend', 'platz']) BU.setPot(c, pot, c.cash > 30 * unit() ? 1 : 0);
    for (const id of Object.keys(EX.EXPERTS)) EX.appointExpert(c, id);
  }
  // Schreibtisch
  log2.liegen += (c.desk?.last ?? []).length; log2.hilfe += (c.desk?.last ?? []).filter((t) => / hat sich darum gekümmert: /.test(t)).length;
  const items = PE.isPresident(c) ? D.desk(c).items : []; // nach der Übergabe bleibt das letzte Anliegen liegen und zählt nicht mehr
  if (PE.isPresident(c)) { const plain = items.filter((it) => LE.MATTERS[it.id]?.part !== 'stories'); tisch.push([c.season, c.level, plain.length, plain.filter((it) => it.past).length, plain.filter((it) => (firsts[it.id] ?? []).at(-1) === c.season).length, items.length - plain.length, CO.dueCouncils(c).length, R.pressNow(c) ? 1 : 0]); }
  items.forEach((it) => { if (LE.MATTERS[it.id]?.part === 'chains' && !it.gesehen) { it.gesehen = 1; ketten.push([c.season, c.level, it.id, it.past?.[0] ?? null]); } });
  items.forEach((it) => { counts[it.id] = (counts[it.id] ?? 0) + 1; (firsts[it.id] ??= []).push(c.season); const m = LE.MATTERS[it.id]; if (m?.tale) tales[m.tale] = (tales[m.tale] ?? new Set()).add(c.season); log.items++; if (firsts[it.id].filter((s) => s < c.season).length) log.known++; });
  if (bot !== 'schlecht') items.forEach((it, i) => {
    if (it.choice != null || !D.eveningsLeft(c)) return;
    const os = D.optionsOf(c, it).filter((o) => !o.off); if (!os.length) return;
    let o = rng.pick(os);
    if (bot === 'klug') { let best = -1e9; for (const x of os) { const was = c; const k = clone(); const k0 = k.cash; try { D.settle(k, i, x.i); } catch { continue; } c = was; const v = value(k, k0); if (v > best) (best = v), (o = x); } C.registerCustomPlayers(c); }
    // gegen/mit: überstimmt das Präsidium bei jeder Gelegenheit bzw. folgt ihm immer (PM-07), sonst wie mittel
    if (CAB && ['gegen', 'mit'].includes(bot)) { const v = CAB.voices(c, it); const sum = (x) => v.reduce((a, m) => a + m.says[x.i].s, 0) * (bot === 'mit' ? 1 : -1); o = [...os].sort((a, b) => sum(b) - sum(a))[0]; }
    attempt('Anliegen ' + it.id, () => D.settle(c, i, o.i));
  });
  for (const id of CO.dueCouncils(c)) { if (!D.eveningsLeft(c) || bot === 'schlecht') break; if (id === 'scouts') { attempt('Suche', () => CO.holdSearch(c, { pos: T.weakSpot(c), effort: 0, by: c.hired ? 'coach' : 'me' })); continue; } const ms = CO.motionsOf(c, id).filter((m) => !m.off); if (ms.length) attempt('Runde ' + id, () => CO.holdCouncil(c, id, rng.pick(ms).id)); }
  if (bot !== 'schlecht' && T.canTalk(c)) { const tp = T.topicsFor(c); const t = attempt('Gespräch', () => T.talkCoach(c, T.lastYear(c) && tp.includes('vertrag') ? 'vertrag' : rng.pick(tp))); if (t?.ask) T.answerCoach(c, t.ask === 'vertrag' ? '2' : rng.pick(['yes', 'no'])); }
  if (bot !== 'schlecht' && ST.canSeat(c)) ST.seat(c, rng.pick(ST.guestsFor(c)));
  if (R.pressNow(c) && !R.pressNow(c).head) { if (bot === 'schlecht') R.decline(c); else R.pressNow(c).qs.forEach((_, i) => R.answer(c, i, rng.int(0, 2))); }
  // Platz und Ausbau
  if (bot !== 'schlecht') {
    attempt('Pflege', () => { PZ.care(c, 'maehen', 'helfer'); PZ.care(c, 'kreide', 'helfer'); if (PZ.platz(c).cond < 0.6) PZ.care(c, 'nachsaeen', 'profi'); });
    if (c.round === 0 && PZ.hasGround(c) && PZ.landState(c) !== 'eigen') { if (bot === 'klug' && c.cash > PZ.purchasePrice(c) * 1.5) attempt('Kauf', () => PZ.buyGround(c)); else if (PZ.termLeft(c) < 4) attempt('Pacht', () => PZ.longLease(c)); }
    const reserve = bot === 'klug' ? 1.25 : 2.5;
    if (WE && bot !== 'schlecht') { const t = WE.topic(c); if (t) { const r = bot === 'klug' ? 1.2 : 2; if (c.cash > t.cost * r) { if (WE.renovate(c)) saniert.push([c.season, c.level, t.group, t.cost, t.bad ? 'marode' : 'abgenutzt']); } else if (c.cash > t.diy * r && WE.renovate(c, 'einsatz')) saniert.push([c.season, c.level, t.group, t.diy, 'eigen']); } }
    if (!F.facilities(c).building) { const ids = Object.keys(F.FACILITIES).filter((id) => F.canBuild(c, id) && c.cash > F.buildCost(c, id) * reserve + 6 * unit()).sort((a, b) => F.buildCost(c, a) - F.buildCost(c, b)); if (ids.length && attempt('Ausbau', () => F.build(c, ids[0], 'handwerker'))) log.built++; }
  }
  if (SM.meetLeft?.(c) > 0 && bot !== 'schlecht') { const slot = SM.freeSlots(c)[0]; if (slot) { const w = [...SM.waysFor(c, slot)].sort((a, b) => b.p - a.p)[0]; if (w) attempt('Sponsorensuche', () => SM.hunt(c, w.id, slot)); } }
  if (AR.isPro(c) && bot !== 'schlecht') for (const idx of AR.expiring(c)) attempt('Vertrag', () => AR.extend(c, idx, 2));
}
let log; const log2 = { hilfe: 0, liegen: 0 };
const snap = [], jahre = []; let gesehen = new WeakSet();
const posten = (t) => t.replace(/\(.*?\)|:.*|–.*|[\d.,]+/g, '').trim();
const buch = () => { for (const l of c.ledger ?? []) if (!gesehen.has(l)) { gesehen.add(l); if (l.amount > 0) log.ein += l.amount; else log.aus -= l.amount; const k = posten(l.text); log.geld[k] = (log.geld[k] ?? 0) + l.amount; } };
for (let y = 0; y < +seasons; y++) {
  log = { pct: [], items: 0, known: 0, built: 0, ein: 0, aus: 0, geld: {} }; gesehen = new WeakSet(c.ledger ?? []);
  const lv = c.level, cash0 = c.cash; let fired = 0, motions = 0, weeks = 0, minCash = Infinity, quiet = 0; const trust = [], mood = []; const coach0 = coaches.length; const t0 = performance.now();
  const r0 = avg(C.humanClub(c).squad.map((i) => C.playerOf(c, i).rating)), ages = avg(C.humanClub(c).squad.map((i) => C.playerOf(c, i).age)), opp = avg(c.clubs.filter((x) => !x.human).flatMap((x) => x.squad.map((i) => C.playerOf(c, i).rating)));
  const visitors = [];
  while (!C.seasonOver(c)) {
    weeks++;
    if (weeks > 150) { errors.push(`FESTGEFAHREN ${c.season}/${c.round}`); break; }
    const ohne = c.clubs.flatMap((k) => k.squad.filter((i) => !c.players[i]).map((i) => `${i} ${k.name}`)); if (ohne.length) errors.push(`OHNE AKTE ${c.season}/${c.round}: ${ohne.slice(0, 4)}`);
    if (B.firedState(c)) { fired++; const o = B.offerClubs(c)[0] ?? B.firedState(c).away[0]; eras.push({ S: c.season, r: c.round, L: c.level, nach: o?.level ?? c.level, rufe: B.firedState(c).offers.length + B.firedState(c).away.length, ruf: c.standing && Math.round(c.standing.v), from: C.humanClub(c).name, to: o?.name }); attempt('Neuer Verein', () => M.takeOver(c, o.id)); }
    if (process.env.STAND && +process.env.STAND === c.season && [0, 6].includes(c.round) && !c.week?.breakWeek) { hire(); writeFileSync(`${process.env.STANDORT}/stand-${c.season}-${c.round}.json`, JSON.stringify(c)); }
    week(); wahlErg();
    for (const { id, o } of CAB?.cabinet(c) ?? []) (treue[id] ??= []).push([c.season, c.round, o.name, Math.round(o.loyal), o.wants, o.manner]);
    if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) attempt('Spiel', () => { const p = C.prepareMatch(c, f, {}); Q.playQuick(c, p); C.recordResult(c, f, p); });
    buch(); attempt('Woche', () => C.finishRound(c)); buch(); wahlErg();
    if (c.flags?.fans?.n) visitors.push(c.flags.fans.n);
    trust.push(B.trustOf(c) ?? 50); mood.push(c.mood ?? 0); minCash = Math.min(minCash, c.cash);
  }
  if (B.firedState(c)) { const o = B.offerClubs(c)[0] ?? B.firedState(c).away[0]; eras.push({ S: c.season, r: c.round, L: c.level, nach: o?.level ?? c.level, rufe: B.firedState(c).offers.length + B.firedState(c).away.length, ruf: c.standing && Math.round(c.standing.v), from: C.humanClub(c).name, to: o?.name, ende: true }); fired++; attempt('Neuer Verein Ende', () => M.takeOver(c, o.id)); }
  ruf.push([c.season, c.level, Math.round(c.standing?.v ?? -1), (c.standing?.traits ?? []).join('+')]);
  const t = C.table(c), pos = t.findIndex((r) => r.club.human) + 1;
  zusage.push([c.season, +(c.desk?.growth?.youth ?? 0).toFixed(3), c.clubLife?.neighbors ?? 0, +(PZ.platz(c).cond).toFixed(2), c.cash > cash0 ? 1 : 0, (c.standing?.sacked ?? []).includes(c.season) ? 0 : 1, (c.election?.lost ?? []).some((x) => x.season === c.season) ? 0 : 1, c.election?.broken?.length ?? 0]);
  // Amt: mit 70 bzw. wenn die Familie will, Nachfolger aus dem Verein (wie legacySeasonEnd)
  const era0 = c.legacy?.eras?.length ?? 0;
  if (WE?.WEAR.on && c.facilities?.hurt === c.season) schaden.push(c.season);
  attempt('Saisonwechsel', () => C.nextSeason(c)); buch();
  jahre.push({ S: c.season - 1, L: lv, ein: Math.round(log.ein), aus: Math.round(log.aus), zuschuss: summe(/^Zuschuss vom Vorstand/), trainer: summe(/^Trainer .*|^Handgeld|^Abfindung/), praemie: summe(/^Prämie vom Vorstand|^Vorstand spendiert/), abzug: c.deductions?.[c.season - 1]?.[C.humanClub(c).id] ?? 0, schuld: c.debt?.minusWeeks ?? 0, groesste: Object.entries(log.geld).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8).map(([k, v]) => `${k.slice(0, 26)} ${Math.round(v)}`).join(', ') });
  const era1 = c.legacy?.eras?.length ?? 0;
  const raw = JSON.stringify(c); const t1 = performance.now(); c = C.migrateCareer(JSON.parse(raw)); const load = performance.now() - t1;
  const own = C.humanClub(c);
  rows.push({ S: c.season - 1, L: lv, Platz: `${pos}/${t.length}`, Kasse0: Math.round(cash0), Kasse1: Math.round(c.cash), 'KasseWL': +(c.cash / unit()).toFixed(0), min: Math.round(minCash), Rückhalt: Math.round(avg(trust)), Stimmung: +avg(mood).toFixed(2), Kader: +r0.toFixed(0), Gegner: +opp.toFixed(0), Alter: +ages.toFixed(1), Zuschauer: Math.round(avg(visitors)), 'neue Trainer': coaches.length - coach0, abgewählt: fired, 'Versamml.': log.pct[0] ?? '-', Anliegen: log.items, bekannt: log.items ? Math.round(100 * log.known / log.items) + '%' : '-', Bauten: Object.keys(c.facilities?.built ?? {}).length, Büro: PE.isPresident(c) ? 'P' : 'T', Amtsalter: L.coachAge(c), Ära: era1 > era0 ? 'neu' : '', Mitglieder: c.etat?.members ?? c.members ?? '', KB: Math.round(raw.length / 1024), ms: Math.round(performance.now() - t0), laden: +load.toFixed(1) });
  if ([5, 10, 20, 30].includes(y + 1)) snap.push({ nach: y + 1, KB: Math.round(raw.length / 1024), groesste: Object.entries(c).map(([k, v]) => [k, Math.round((JSON.stringify(v)?.length ?? 0) / 1024)]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join(', '), chronik: c.saga?.chronicle?.length, ehemalige: Object.keys(c.formers ?? {}).length, alumni: c.alumni?.length, legenden: c.legends?.length ?? 0, rekorde: c.history?.length, erben: c.heirs?.kids?.length ?? 0, tote: c.farewell?.dead?.length ?? 0, trainerliste: c.legacy?.hiredLog?.length ?? 0 });
}
console.log(`### ${bot}, Seed ${seed}, Start Liga ${level}, ${seasons} Saisons, Ligagröße ${size}, ${diffId}`);
console.table(rows); console.table(snap);
console.log('Jahresrechnung'); for (const j of jahre) console.log('J', j.S, 'L' + j.L, 'ein', j.ein, 'aus', j.aus, '|', j.groesste);
if (WE?.WEAR.on) console.log('Sanierungen', saniert.length, saniert.map((x) => x.join('/')).join(' '), '| Schäden', schaden.length, schaden.join(' '));
for (const e of [...(c.pastClubs ?? []), ...(c.legacy?.eras ?? [])]) if (e.book) console.log('Bilanz', e.name, e.from, '–', e.to, '„' + e.book.name + '“', '|', e.book.lines.join(' '), '|', e.book.stays.join(' '));
if (amtlich.size) console.log('Bekannte im Amt', amtlich.size, 'eigene Jugend', [...amtlich.values()].filter((o) => o.home).length, [...amtlich.values()].map((o) => `${o.S} ${o.name} (${o.id}, ${o.age}, ${o.apps} Spiele${o.home ? ', eigenes Kind' : ''})`).join(' · '));
console.log('Ären', JSON.stringify(c.legacy?.eras?.map((e) => ({ n: e.name, von: e.from, bis: e.to, t: e.titles, als: e.office ?? e.role, wie: e.how }))));
console.log('Abwahl/Entlassung', JSON.stringify(eras)); console.log('Trainer', coaches.length, JSON.stringify(coaches.slice(0, 40)));
const ids = Object.entries(counts).sort((a, b) => b[1] - a[1]);
console.log('Anliegen', ids.reduce((s, x) => s + x[1], 0), 'verschiedene', ids.length, 'häufigste', ids.slice(0, 12).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('Geschichten', Object.entries(tales).map(([k, v]) => `${k}: ${[...v].join('/')}`).join(' | '));
console.log('Neue Anliegen je Saison', (() => { const n = {}; for (const [, ss] of Object.entries(firsts)) n[ss[0]] = (n[ss[0]] ?? 0) + 1; return JSON.stringify(n); })());
if (Object.keys(treue).length) for (const [id, t] of Object.entries(treue)) { const je = {}; for (const [S, , n, v] of t) { const k = (je[S] ??= {}); (k[n] ??= []).push(v); } console.log('Treue', id.padEnd(6), 'Spanne', Math.min(...t.map((x) => x[3])), '–', Math.max(...t.map((x) => x[3])), 'Leute', new Set(t.map((x) => x[2])).size, 'eng', Math.round(t.filter((x) => x[3] >= 75).length / t.length * 100) + ' %', '|', Object.entries(je).slice(0, 12).map(([S, k]) => `${S}: ${Object.entries(k).map(([n, v]) => `${n.split(' ')[0]} ${v[0]}→${v.at(-1)}`).join(', ')}`).join(' · ')); }
if (Object.keys(treue).length) console.log('Abgänge', JSON.stringify((c.assembly?.gone ?? []).map((g) => `${g.season} ${g.name} ${g.id} ${g.why}`)), 'Hilfen', log2.hilfe, 'liegen geblieben', log2.liegen);
if (ruf.some((r) => r[2] >= 0)) console.log('Ruf', ruf.map(([S, L, v, t]) => `${S}/L${L} ${v}${t ? ' ' + t : ''}`).join(' · '));
if (wahlen.length) { const j = wahlen.filter((w) => w.gegen !== '-'); console.log('Wahlen', wahlen.length, 'mit Gegner', j.length, 'verloren', j.filter((w) => w.won === false).length); for (const w of wahlen) console.log('W', JSON.stringify(w)); console.log('Wahlkampf', kampf.join(', ')); console.log('Zusagen', zusage.map((z) => z.join('/')).join(' ')); }
if (ketten.length) {
  const tale = (id) => LE.MATTERS[id].tale, start = ketten.filter((k) => !LE.MATTERS[k[2]].step), n = {};
  for (const k of ketten) (n[tale(k[2])] ??= []).push(`${k[0]} ${k[2]}`);
  const wait = ketten.filter((k) => k[3] !== null).map((k) => k[0] - k[3]);
  console.log('Ketten', ketten.length, 'Stationen in', new Set(ketten.map((k) => k[0])).size, 'Saisons, begonnen', start.length, 'verschiedene', Object.keys(n).length, 'Wartezeit im Schnitt', (wait.reduce((a, b) => a + b, 0) / Math.max(1, wait.length)).toFixed(1), 'höchstens', Math.max(0, ...wait), 'am Ende offen', c.due?.length ?? 0);
  for (const [k, v] of Object.entries(n)) console.log('  ', k, v.join(' → '));
}
console.log('Liga im Schnitt', (ruf.reduce((a, r) => a + r[1], 0) / ruf.length).toFixed(2), 'Abwahlen', eras.length);
console.log('Rechenzeit gesamt', Math.round((performance.now() - t00) / 1000), 's, Fehler', errors.length); errors.slice(0, 8).forEach((e) => console.log('  ', e));
if (out) writeFileSync(out, JSON.stringify(c));
if (process.env.KURZ) writeFileSync(process.env.KURZ, JSON.stringify({ rows, jahre, eras, coaches, fehler: errors, tisch, counts }));
