// Welcher Bodenwert macht es? Dieselben Ligaspiele wie kunst.mjs, nur Kunstrasen mit geänderten Werten. node kunstteil.mjs <Repo> <Liga> <Startwert> <Spieltage> <Name> <JSON> → je Spiel eine Zeile { boden, liga, tore, … }
import { pathToFileURL } from 'node:url';
const [R, level, seed, days, name, over] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createCareer, startWeek, prepareMatch, clubById } = await imp('career/career.js'), { moveTo } = await imp('career/clubchange.js'), { ensureLeagues } = await imp('career/pyramid.js'), { ARTIFICIAL } = await imp('career/kunstrasen.js'), { stepMatch } = await imp('sim/match.js');
Object.assign((await imp('sim/surfaces.js')).SURFACES.artificial, JSON.parse(over));
const c = createCareer({ seed: +seed }); if (+level > 1) moveTo(c, ensureLeagues(c)[+level][3].id, +level);
for (let d = 0; d < +days; d++) { c.round = d; c.week = null; startWeek(c); c.week.weather = { ...c.week.weather, id: 'sonne', leaves: false };
  for (const f of c.fixtures[d].filter((f) => ![f.home, f.away].some((id) => clubById(c, id).human)).slice(0, 3))
    for (const on of [true]) { Object.assign(ARTIFICIAL, { on, share: 1 }); const m = prepareMatch(c, f).match, n = { shot: 0, pass: 0, out: 0, injury: 0 }; m.sim = true;
      let i = 0; while (m.phase !== 'ended' && i++ < 60 * 900) { m.events.length = 0; stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type in n) n[e.type]++; }
      console.log(JSON.stringify({ boden: name, liga: +level, spiel: `${seed}-${d}-${f.home}`, h: m.score[0], a: m.score[1], ...n })); } }
