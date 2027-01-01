// Wie viel Abwechslung hat der Präsident? node praes_wieder.mjs <Repo>: je Liga 3 Karrieren × 3 Saisons, gewürfelte Ergebnisse, zufällige Entscheidungen.
import { pathToFileURL } from 'node:url';
const repo = process.argv[2], at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), CO = await at('career/councils.js'), S = await at('career/stand.js'), { price } = await at('career/deskmatters.js'), { createRng } = await at('core/rng.js');
for (const level of [1, 5, 8, 11]) {
  let weeks = 0, seasons = 0, items = 0, rounds = 0, half = 0, events = 0, quiet = 0; const first = [], all = [], ev = [];
  for (let n = 0; n < 3; n++) {
    const c = C.createCareer({ seed: 4100 + n * 23, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    c.level = level; c.cash = 60 * price(c, 1); const r = createRng(n * 7 + level), seen = {}, evs = {};
    for (let y = 0; y < 3; y++) {
      const inS = {};
      while (!C.seasonOver(c)) {
        if (!c.hired) P.appointCoach(c, P.coachApplicants(c)[r.int(0, 2)]);
        if (!c.week?.breakWeek) {
          const it = D.desk(c).items; items += it.length; let k = it.length;
          for (const i of it) (seen[i.id] = (seen[i.id] ?? 0) + 1), (inS[i.id] = (inS[i.id] ?? 0) + 1);
          const due = CO.dueCouncils?.(c)?.length ?? 0; rounds += due; k += due;
          if (S.canSeat(c)) { half++; k++; }
          const e = c.week?.event; if (e) { events++; k++; evs[e.id] = (evs[e.id] ?? 0) + 1; }
          if (!k) quiet++; weeks++;
          it.forEach((x, i) => { const os = D.optionsOf(c, x).filter((o) => !o.off); if (os.length && D.eveningsLeft(c)) D.settle(c, i, r.pick(os).i); });
        }
        c.cash += 6 * price(c, 1);
        if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1 } : x < 0.6 ? { home: 1, away: 1 } : { home: 0, away: 2 }; }
        C.finishRound(c); if (c.board?.fired) c.board.fired = null, c.board.trust = 50;
      }
      seasons++; if (y === 0) first.push(Object.keys(inS).length); if (y < 2) { C.nextSeason(c); c.level = level; }
    }
    all.push(Object.values(seen)); ev.push(evs);
  }
  const m = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`Liga ${level}: ${(weeks / seasons).toFixed(0)} Spielwochen je Saison; je Woche ${(items / weeks).toFixed(1)} Anliegen, ${(rounds / weeks).toFixed(2)} Runden, ${(half / weeks).toFixed(2)} Gäste, ${(events / weeks).toFixed(2)} Ereignisse; leer ${quiet}; verschiedene Anliegen in Saison 1: ${m(first).toFixed(0)}, jedes kommt in 3 Saisons ${m(all.map(m)).toFixed(1)}-mal; verschiedene Ereignisse in 3 Saisons ${m(ev.map((e) => Object.keys(e).length)).toFixed(0)}`);
}
