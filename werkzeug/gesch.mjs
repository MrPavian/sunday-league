// Präsident auf Dauer (ROADMAP 89 a): mit und ohne Geschichten/eigene Anliegen. node gesch.mjs <Repo> <Karrieren> <Jahre> [Ligen]
import { pathToFileURL } from 'node:url';
const [repo, N = '6', J = '3', L = '1,3,5,8,9,11'] = process.argv.slice(2), at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), { MATTERS, price } = await at('career/deskmatters.js'), { createRng } = await at('core/rng.js'), CH = await at('career/clubchange.js'), PY = await at('career/pyramid.js');
const m = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), sets = {};
for (const level of L.split(',').map(Number)) for (const on of [false, true]) {
  D.DESK.stories = D.DESK.leagues = on;
  const r1 = [], rep = [], ids = new Set(), cash = [], trust = [], youth = [], team = [], mood = [], happy = [], nb = [], started = [], done = [], len = []; let weeks = 0, items = 0, steps = 0, own = 0, seasons = 0;
  for (let n = 0; n < +N; n++) {
    const c = C.createCareer({ seed: 4100 + n * 23, leagueSize: +(process.env.GROESSE ?? 0) || undefined, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    if (process.env.GROESSE === '20' && level > 1) CH.moveTo(c, PY.ensureLeagues(c)[level][2].id, level); c.level = level; c.cash = 200 * price(c, 1); const r = createRng(n * 7 + level), seen = {}; let extra = 0, begun = 0;
    for (let y = 0; y < +J; y++) {
      const inS = new Set();
      while (!C.seasonOver(c)) {
        if (!c.hired) P.appointCoach(c, P.coachApplicants(c)[r.int(0, 2)]);
        if (!c.week?.breakWeek) {
          weeks++;
          const it = D.desk(c).items; items += it.length;
          it.forEach((x, i) => {
            const e = MATTERS[x.id]; seen[x.id] = (seen[x.id] ?? 0) + 1; inS.add(x.id); ids.add(x.id);
            if (e.part === 'stories') { steps++; if (!e.step) begun++; } if (e.part === 'leagues') own++;
            const os = D.optionsOf(c, x).filter((o) => !o.off), before = c.cash;
            if (os.length && D.eveningsLeft(c)) { const t = D.settle(c, i, r.pick(os).i); if (!t || /undefined|NaN|null/.test(t)) console.log('FEHLER', x.id, t); }
            extra += c.cash - before;
          });
        }
        c.cash += 6 * price(c, 1);
        if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1 } : x < 0.6 ? { home: 1, away: 1 } : { home: 0, away: 2 }; }
        C.finishRound(c); if (c.board) trust.push(c.board.trust); mood.push(c.mood ?? 0); if (c.hired) happy.push(c.hired.happy);
        if (c.board?.fired) (c.board.fired = null), (c.board.trust = 50);
      }
      seasons++; if (y === 0) r1.push(inS.size); youth.push(c.desk.growth.youth); team.push(c.desk.growth.team); nb.push(c.clubLife?.neighbors ?? 0);
      if (y < +J - 1) { C.nextSeason(c); if (process.env.GROESSE !== '20') c.level = level; }
    }
    rep.push(m(Object.values(seen))); cash.push(extra / +J / price(c, 1)); started.push(begun);
  }
  sets[`${level}${on}`] = ids; const f = (v, d = 1) => v.toFixed(d).replace('.', ',');
  console.log(`Liga ${String(level).padStart(2)} ${on ? 'neu ' : 'alt '} ${f(weeks / seasons, 0)} Wochen | je Woche ${f(items / weeks)} Anliegen (${f(own / weeks, 2)} eigene, ${f(steps / weeks, 2)} Geschichte) | Saison 1: ${f(m(r1), 0)} verschiedene, in ${J} Saisons ${ids.size}, jedes ${f(m(rep))}-mal | Geschichten je Saison ${f(m(started) / +J)} | Kasse/Jahr ${f(m(cash))} Löhne | Rückhalt ${f(m(trust), 0)} Stimmung ${f(m(mood), 2)} Trainer ${f(m(happy), 0)} Jugend ${f(m(youth), 3)} Team ${f(m(team), 3)} Nachbarn ${f(m(nb))}`);
}
const ov = (a, b) => { const A = sets[a], B = sets[b]; return A && B ? `${[...A].filter((x) => B.has(x)).length} von ${A.size}` : '–'; };
console.log('gleich in Liga 1 und 8: alt', ov('1false', '8false'), '| neu', ov('1true', '8true'));
