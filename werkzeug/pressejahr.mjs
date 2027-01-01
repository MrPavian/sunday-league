// Presserunden des Präsidenten (ROADMAP 89 b): aus/an vergleichen. node pressejahr.mjs <Repo> <Karrieren> <Jahre> [Ligen]
import { pathToFileURL } from 'node:url';
const [repo, N = '6', J = '3', L = '1,3,5,8,9,11'] = process.argv.slice(2), at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), R = await at('career/pressroom.js'), { MATTERS, price } = await at('career/deskmatters.js'), { createRng } = await at('core/rng.js'), CH = await at('career/clubchange.js'), PY = await at('career/pyramid.js'), { trustOf } = await at('career/pressure.js');
const m = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), f = (v, d = 1) => v.toFixed(d).replace('.', ','), all = {};
for (const level of L.split(',').map(Number)) for (const mode of ['aus', 'zufall', 'schweigt']) {
  D.DESK.press = mode !== 'aus';
  const trust = [], mood = [], happy = [], sup = [], cash = [], rel = [], kinds = new Set(), media = new Set(); let rounds = 0, seasons = 0, good = 0, heads = 0, kept = 0, broken = 0, recall = 0;
  for (let n = 0; n < +N; n++) {
    const c = C.createCareer({ seed: 5200 + n * 31, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    if (level > 1) CH.moveTo(c, PY.ensureLeagues(c)[level][2].id, level); c.level = level; c.cash = 200 * price(c, 1);
    const r = createRng(n * 7 + level), q = createRng(n * 13 + level); let extra = 0;
    for (let y = 0; y < +J; y++) {
      while (!C.seasonOver(c)) {
        if (!c.hired) P.appointCoach(c, P.coachApplicants(c)[r.int(0, 2)]);
        if (r.chance(0.02) && c.hired) P.fireCoach(c);
        const p = R.pressNow(c), before = c.cash;
        if (p && !p.head) {
          rounds++; media.add(p.medium); p.qs.forEach((x) => { kinds.add(x.id); all[x.id] = (all[x.id] ?? 0) + 1; if (x.id === 'recall') recall++; const t = R.questionText(c, x); if (/undefined|NaN|null/.test(t)) console.log('FEHLER', x.id, t); });
          if (mode === 'schweigt') R.decline(c); else p.qs.forEach((_, i) => R.answer(c, i, q.int(0, 2)));
          if (p.head) { heads++; good += p.head.good; }
        }
        extra += c.cash - before;
        c.cash += 6 * price(c, 1);
        if (!c.week?.breakWeek) for (const g of C.currentFixtures(c)) { const x = r.next(); g.result = x < 0.4 ? { home: 2, away: 1 } : x < 0.6 ? { home: 1, away: 1 } : { home: 0, away: 2 }; }
        const w0 = c.presse?.words.length ?? 0, t0 = JSON.stringify(c.presse?.recall ?? null);
        C.finishRound(c);
        const gone = w0 - (c.presse?.words.length ?? 0); if (gone > 0) { const b = c.presse.recall && JSON.stringify(c.presse.recall) !== t0 ? 1 : 0; broken += b; kept += gone - b; }
        trust.push(trustOf(c) ?? 50); mood.push(c.mood ?? 0); if (c.hired) happy.push(c.hired.happy); sup.push(c.clubLife?.supporters ?? 0);
        if (c.board?.fired) (c.board.fired = null), (c.board.trust = 50);
      }
      seasons++; if (y < +J - 1) C.nextSeason(c);
    }
    cash.push(extra / +J / price(c, 1)); rel.push(m(Object.values(c.presse?.rel ?? { x: 0 })));
  }
  console.log(`Liga ${String(level).padStart(2)} ${mode.padEnd(8)} | Runden je Saison ${f(rounds / seasons)} | freundlich ${f(100 * good / Math.max(1, heads), 0)} % | Fragen ${kinds.size}, Medien ${media.size}, Nachfragen ${recall} | gehalten ${kept}, gebrochen ${broken} | Verhältnis ${f(m(rel))} | Rückhalt ${f(m(trust), 0)} Stimmung ${f(m(mood), 2)} Trainer ${f(m(happy), 0)} Fans ${f(m(sup), 0)} Kasse/Jahr ${f(m(cash))} Löhne`);
}
console.log(Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
