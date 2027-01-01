// topf.mjs <Repo> [Karrieren]: Auslosungen mit Klubkoeffizient – Regeln, Dauer, eigener Topf über sechs Saisons mit gewürfelten Ergebnissen.
import { pathToFileURL } from 'node:url';
const repo = process.argv[2], n = +(process.argv[3] ?? 10), at = (p) => import(pathToFileURL(`${repo}/src/career/${p}`));
const C = await at('career.js'), E = await at('europa.js'), K = await at('eurocoef.js'); K.COEF.on = true;
const bad = [], ms = [], potBy = {}, coefBy = {}, reach = {};
for (let k = 0; k < n; k++) for (const kind of ['eu1', 'eu2', 'eu3']) {
  const c = C.createCareer({ seed: 500 + k * 7 }); c.level = 12; c.strength = 4; const str = +(process.argv[4] ?? 0); if (str) for (const i of C.humanClub(c).squad) c.players[i].delta = Object.fromEntries(['pace', 'stamina', 'technique', 'passing', 'shooting', 'tackling', 'heading', 'keeping'].map((a) => [a, str]));
  for (let y = 0; y < 6; y++) {
    c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } }; c.pokale = {};
    const t = performance.now(), cup = E.startEuro(c); ms.push(performance.now() - t);
    const g = cup.lp.days.flat(), by = Object.fromEntries(cup.field.map((f) => [f.id, f])), six = kind === 'eu3';
    for (const f of cup.field) {
      const mine = g.filter((x) => x.home === f.id || x.away === f.id), opp = mine.map((x) => by[x.home === f.id ? x.away : x.home]), land = {}; for (const o of opp) land[o.country] = (land[o.country] ?? 0) + 1;
      if (mine.length !== (six ? 6 : 8) || new Set(opp).size !== mine.length) bad.push('Zahl'); if (land[f.country]) bad.push('eigenes Land'); if (Math.max(...Object.values(land)) > 2) bad.push('drei aus einem Land');
      const pots = {}; for (const o of opp) pots[o.pot] = (pots[o.pot] ?? 0) + 1; if (Object.keys(pots).length !== (six ? 6 : 4) || Object.values(pots).some((v) => v !== (six ? 1 : 2))) bad.push('Topf');
      const home = {}; for (const x of mine) if (x.home === f.id) { const q = six ? by[x.away].pot >> 1 : by[x.away].pot; home[q] = (home[q] ?? 0) + 1; } if (Object.keys(home).length !== (six ? 3 : 4) || Object.values(home).some((v) => v !== 1)) bad.push('Heim');
    }
    const key = `${kind} ${y + 1}`; (potBy[key] ??= []).push(cup.field[0].pot + 1); (coefBy[key] ??= []).push(cup.field[0].coef);
    let i = 0; while (!cup.done && i++ < 60) E.playSlot(c, cup, cup.cursor);
    if (kind === 'eu3' && y === 0 && k === 0) console.log('eu3 Termine', cup.slots.map((s) => `${s.stage}${s.md ?? s.leg}:${s.week}${s.day}`).join(' '));
    (reach[key] ??= []).push(cup.reached); E.euroSeasonEnd(c, { pos: 10, level: 12, rows: c.clubs.map((club) => ({ club })) }); c.season++;
  }
}
const m = (a) => a.reduce((x, y) => x + y, 0) / a.length;
console.log('Verstöße', bad.length, [...new Set(bad)]); ms.sort((a, b) => a - b); console.log(`Auslosung ms: Mitte ${ms[ms.length >> 1].toFixed(0)}, langsamste ${ms.at(-1).toFixed(0)}, Anzahl ${ms.length}`);
for (const k of Object.keys(potBy)) console.log(k, 'Topf', potBy[k].join(''), 'Koeffizient Ø', m(coefBy[k]).toFixed(1), reach[k].join(' '));
