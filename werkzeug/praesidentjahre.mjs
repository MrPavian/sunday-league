// Was der Schreibtisch des Präsidenten bewirkt: node praesidentjahre.mjs <Repo> <Karrieren je Liga> [Jahre=3] [Ligen=1,3,5,8,11]
// Ergebnisse gewürfelt (40/20/40), sonst läuft jede Woche wie im Spiel (finishRound, nextSeason). Geld aus Spielen fehlt also, verglichen
// wird immer gegen „aus“ mit denselben Karrieren.
import { pathToFileURL } from 'node:url';
const [repo, N = '10', J = '3', L = '1,3,5,8,11'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), A = await at('career/assembly.js'), T = await at('career/coachtalk.js'), B = await at('career/clubbudget.js'), S = await at('career/stand.js'), PR = await at('career/pressure.js');
const { price } = await at('career/deskmatters.js'); const { createRng } = await at('core/rng.js'); const { isPresident } = await at('career/personal.js');
const pick = {
  aus: null,
  nichts: { },
  zufall: { m: (c, os, r) => r.pick(os), budget: (c, r) => Object.fromEntries(Object.keys(B.POTS).map((k) => [k, r.int(-1, 1)])), talk: (c, r) => r.pick(T.topicsFor(c)), ans: (r) => r.pick(['yes', 'no', '1', '2']), as: (c, r) => ({ fee: r.int(-1, 1), oath: r.pick(A.oathsFor(c)), vize: r.pick(['organisator', 'kennt']), jugend: r.pick(['lizenz', 'herz']) }), guest: (c, r) => r.pick(S.guestsFor(c)), half: (c, os, r) => r.pick(os) },
  sparsam: { m: (c, os) => [...os].sort((a, b) => a.cost - b.cost)[0], budget: () => ({ trainer: -1, kader: -1, jugend: -1, platz: -1 }), talk: () => 'lage', ans: () => 'no', as: () => ({ fee: 1, oath: 'kasse', vize: 'organisator', jugend: 'lizenz' }), guest: (c) => S.guestsFor(c).includes('rathaus') ? 'rathaus' : 'nachbar', half: (c, os) => os.find((o) => o.id === 'gast') },
  zahlt: { m: (c, os) => [...os].sort((a, b) => b.cost - a.cost)[0], budget: () => ({ trainer: 1, kader: 1, jugend: 1, platz: 1 }), talk: (c) => (T.topicsFor(c).includes('vertrag') && T.lastYear(c) ? 'vertrag' : 'lage'), ans: () => '2', as: () => ({ fee: 0, oath: 'ziel', vize: 'organisator', jugend: 'lizenz' }), guest: () => 'fans', half: (c, os) => os.find((o) => o.id === 'runde' && !o.off) ?? os.at(-1) },
};
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const res = {};
for (const level of L.split(',').map(Number)) for (const [name, p] of Object.entries(pick)) {
  const e = { cash: [], trust: [], mood: [], happy: [], youth: [], team: [], nb: [], sup: [], pct: [], items: 0, left: 0, weeks: 0, vac: 0, fired: 0, cond: [] };
  for (let n = 0; n < +N; n++) {
    D.DESK.on = !!p;
    const c = C.createCareer({ seed: 4100 + n * 23, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    c.level = level; c.cash = 60 * price(c, 1); const r = createRng(n * 7 + level);
    const hire = () => { if (!c.hired) { const k = P.coachApplicants(c)[r.int(0, 2)]; if (!P.appointCoach(c, k).ok) c.cash += 1; } };
    hire();
    for (let y = 0; y < +J; y++) {
      while (!C.seasonOver(c)) {
        hire(); if (c.pressure) c.board && (c.board.fired = null);
        if (p?.m && !c.week?.breakWeek) {
          if (c.round === 0) for (const [k, v] of Object.entries(p.budget(c, r))) B.setPot(c, k, v);
          if (A.assemblyDue(c)) { const x = A.holdAssembly(c, p.as(c, r)); e.pct.push(x.pct); }
          D.desk(c).items.forEach((it, i) => { const os = D.optionsOf(c, it).filter((o) => !o.off); const o = os.length && p.m(c, os, r); if (o && D.eveningsLeft(c)) D.settle(c, i, o.i); });
          if (T.canTalk(c)) { const t = T.talkCoach(c, p.talk(c, r)); if (t?.ask) T.answerCoach(c, p.ans(r)); }
          if (S.canSeat(c)) S.seat(c, p.guest(c, r));
          if (S.halfDue(c)) { const os = S.halfOptions(c).filter((o) => !o.off); const o = p.half(c, os, r); if (o) S.halfChoice(c, o.id, [r.int(0, 2), r.int(0, 2)]); }
        }
        if (p) { e.items += D.desk(c).items.length; e.left += D.desk(c).items.filter((i) => i.choice === null).length; }
        e.weeks++; e.vac += !c.hired;
        c.cash += 6 * price(c, 1); if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1 } : x < 0.6 ? { home: 1, away: 1 } : { home: 0, away: 2 }; }
        C.finishRound(c);
        e.mood.push(c.mood ?? 0); if (c.board) e.trust.push(c.board.trust); if (c.hired) e.happy.push(c.hired.happy); e.cond.push(c.platz?.cond ?? 1);
        if (c.board?.fired) { e.fired++; c.board.fired = null; c.board.trust = 50; }
      }
      e.youth.push(c.desk?.growth?.youth ?? 0); e.team.push(c.desk?.growth?.team ?? 0);
      if (y < +J - 1) C.nextSeason(c);
    }
    e.nb.push(c.clubLife?.neighbors ?? 0); e.sup.push(c.clubLife?.supporters ?? 0); e.cash.push((c.cash - 60 * price(c, 1)) / +J / price(c, 1));
  }
  (res[level] ??= {})[name] = e;
  const f = (v, d = 2) => v.toFixed(d).padStart(6);
  console.log(`Liga ${String(level).padStart(2)} ${name.padEnd(8)} Kasse/Jahr ${f(mean(e.cash) - mean(res[level].aus.cash), 1)} Wochenlöhne | Rückhalt ${f(mean(e.trust), 0)} Stimmung ${f(mean(e.mood))} Trainer ${f(mean(e.happy), 0)} vakant ${f(e.vac / e.weeks)} | Jugend ${f(mean(e.youth), 3)} Team ${f(mean(e.team), 3)} Platz ${f(mean(e.cond))} | Nachbarn ${f(mean(e.nb), 1)} Fans ${f(mean(e.sup), 1)} | Zustimmung ${f(mean(e.pct), 0)} | je Woche ${f(e.items / e.weeks, 1)} Anliegen, liegen ${f(e.left / e.weeks, 1)} | abgewählt ${e.fired}`);
}
