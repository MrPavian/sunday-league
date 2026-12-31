// langlauf.mjs <dir> <Seed> <Stufe> <Größe 8|20> <Saisons> [Spielstand-Datei] [Spieltage der letzten Saison]: ganzer Wochenablauf mit Schnellspielen (auch das eigene).
// Je Saison: Platz, Kasse, Stärke, Alter, Verletzte, Stimmung, Rückhalt, Entlassungen, Buchungen nach Art.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [,, d, seed, level, size, seasons, out, stop] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const C = await imp('career'), P = await imp('pyramid'), M = await imp('clubchange'), Q = await imp('quickmatch'), E = await imp('events'), S = await imp('sponsors'), B = await imp('pressure'), Po = await imp('pokal'), Eu = await imp('europa'), Rel = await imp('relegation');
const { createRng } = await import(`file://${d}/src/core/rng.js`);
let c = C.createCareer({ seed: +seed, leagueSize: +size, coach: { first: 'Uwe', last: 'Brandt', age: 44, relation: 'ledig', profession: 'Elektriker', style: 'libero', children: [], role: 'coach' } });
c.pressure ??= true; if (+level > 1) { const L = P.ensureLeagues(c)[+level]; M.moveTo(c, L[Math.floor(L.length / 2)].id, +level); }
const rng = createRng(+seed + 1); const errors = []; const rows = []; let tRound = 0, nRound = 0, tSeason = 0, maxSave = 0;
const attempt = (what, f) => { try { return f(); } catch (err) { errors.push(`${what} ${c.season}/${c.round}: ${err.stack.split('\n').slice(0, 3).join(' | ')}`); } };
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (let y = 0; y < +seasons; y++) {
  const cash0 = c.cash, led = {}; let hurt = 0, weeks = 0, fired = 0, away = 0; const r0 = avg(C.humanClub(c).squad.map((i) => C.playerOf(c, i).rating)), lv = c.level, all0 = avg(c.clubs.filter((x) => !x.human).flatMap((x) => x.squad.map((i) => C.playerOf(c, i).rating)));
  while (!C.seasonOver(c)) {
    if (y === +seasons - 1 && stop && c.round >= +stop) break;
    const me = C.humanClub(c); weeks++; hurt += me.squad.filter((i) => (c.players[i].injuryWeeks ?? 0) > 0).length; away += me.squad.filter((i) => c.week?.availability?.[i] === 'no').length;
    for (let i = (c.offers ?? []).length - 1; i >= 0; i--) S.acceptSponsor(c, i);
    if (B.firedState(c)) { fired++; attempt('Neuer Verein', () => M.takeOver ? M.takeOver(c, B.offerClubs(c)[0].id) : null); }
    const e = c.week?.event; if (e && e.choice === null) attempt('Ereignis ' + e.id, () => E.resolveEvent(c, rng.int(0, e.options.length - 1)));
    const n0 = c.ledger.length, last = c.ledger.at(-1); const t0 = performance.now();
    if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) attempt('Spiel', () => { const p = C.prepareMatch(c, f, {}); Q.playQuick(c, p); C.recordResult(c, f, p); });
    attempt('Woche', () => C.finishRound(c)); tRound += performance.now() - t0; nRound++;
    const L = c.ledger; let i = last ? L.lastIndexOf(last) + 1 : 0; for (; i < L.length; i++) { const k = L[i].text.replace(/[\d.,€:()„“"]+.*/, '').trim().slice(0, 26); led[k] = (led[k] ?? 0) + L[i].amount; }
  }
  if (y === +seasons - 1 && stop) break;
  const t = C.table(c), pos = t.findIndex((r) => r.club.human) + 1; const goals = c.fixtures.flat().filter((f) => f.result).map((f) => f.result.home + f.result.away);
  const top = Object.values(c.players).map((p) => p?.goals ?? 0).sort((a, b) => b - a).slice(0, 3);
  const me = C.humanClub(c); const row = { S: c.season, L: lv, Platz: `${pos}/${t.length}`, Sieger: t[0].pts, Letzter: t.at(-1).pts, 'T/Sp': +avg(goals).toFixed(2), Tj: top.join(' '), Kasse0: Math.round(cash0), Kasse1: Math.round(c.cash), Str0: +r0.toFixed(1), Str1: +avg(me.squad.map((i) => C.playerOf(c, i).rating)).toFixed(1), Gegner0: +all0.toFixed(1), Gegner1: +avg(c.clubs.filter((x) => !x.human).flatMap((x) => x.squad.map((i) => C.playerOf(c, i).rating))).toFixed(1), Alter: +avg(me.squad.map((i) => C.playerOf(c, i).age)).toFixed(1), Kader: me.squad.length, verletzt: +(hurt / weeks).toFixed(2), Absagen: +(away / weeks).toFixed(1), Stimmung: +(c.mood ?? 0).toFixed(2), Rueck: B.trustOf(c), fired };
  rows.push(row); if (y === 0) console.log(`Buchungen Saison 1, Stufe ${lv}, Größe ${size}:`, Object.entries(led).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v)}`).join(' | '));
  const t1 = performance.now(); attempt('Saisonwechsel', () => C.nextSeason(c)); tSeason += performance.now() - t1; maxSave = Math.max(maxSave, JSON.stringify(c).length);
}
console.table(rows); console.log('Woche', Math.round(tRound / nRound), 'ms, Saisonwechsel', Math.round(tSeason / Math.max(1, rows.length)), 'ms, Spielstand', Math.round(maxSave / 1024), 'KB, Fehler', errors.length); errors.slice(0, 6).forEach((e) => console.log(' ', e.slice(0, 400)));
if (out) { const { writeFileSync } = await import('node:fs'); writeFileSync(out, JSON.stringify(c)); }
