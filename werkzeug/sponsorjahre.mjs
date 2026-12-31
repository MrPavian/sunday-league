// Sponsorengeld über mehrere Jahre je Vorgehen: node sponsorjahre.mjs <Repo> <Karrieren je Liga> [Jahre=5] [Ligen=1,2,3,5,8,11]
// Zählt alles, was über die Sponsorenfunktionen in die Kasse kommt oder geht. Ergebnisse gewürfelt (40 % Sieg, 20 % Remis, 40 % Niederlage).
import { pathToFileURL } from 'node:url';
const [repo, N = '30', J = '5', L = '1,2,3,5,8,11'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), S = await at('career/sponsors.js'), T = await at('career/sponsortalk.js'), W = await at('career/sponsorwish.js'), M = await at('career/sponsormeet.js');
const { createRng } = await at('core/rng.js');
const idx = (c, slot) => c.offers.findIndex((o) => o.slot === slot && S.onTable(c, o));
const slotsOpen = (c) => [...new Set(c.offers.filter((o) => S.onTable(c, o)).map((o) => o.slot))];
const quick = (c, slot) => { const i = idx(c, slot); if (i >= 0) { T.openTalk(c, i); T.signTalk(c, i); } };
function talk(c, slot) {
  for (let guard = 0; guard < 4; guard++) {
    const i = idx(c, slot); if (i < 0) return;
    const o = c.offers[i]; T.openTalk(c, i);
    if (o.talk.tries === 0) for (const id of T.argsFor(o).map((a) => [a, T.ARGS[a].w[o.trait] * T.argFacts(c, o, a).v]).sort((a, b) => b[1] - a[1]).slice(0, 2).filter((x) => x[1] > 0.35).map((x) => x[0])) T.argue(c, i, id);
    const own = T.favoursFor(c, o)[0];
    const d = { weekly: o.weekly * 1.18, term: 1, bonus: o.bonus, wish: W.WISHES[own].kind === 'tat' ? own : null };
    let r = null;
    for (let k = 0; k < 2 && o.talk.patience > 1; k++) { r = T.propose(c, i, d); if (r !== 'counter') break; }
    if (r === 'gone') continue;
    T.signTalk(c, i); return;
  }
}
const search = (c, sign) => { for (let g = 0; g < 4 && M.meetLeft(c) > 0 && M.freeSlots(c).length; g++) { const slot = M.freeSlots(c)[0]; const w = M.waysFor(c, slot).sort((a, b) => b.p - a.p)[0]; if (M.hunt(c, w.id, slot)) sign(c, slot); } };
const pol = {
  'heute: annehmen': { neu: false, pre: (c) => slotsOpen(c).forEach((s) => S.acceptSponsor(c, idx(c, s))) },
  'heute: nachverhandeln': { neu: false, pre: (c) => slotsOpen(c).forEach((s) => { S.negotiate(c, idx(c, s)); const i = idx(c, s); if (i >= 0) S.acceptSponsor(c, i); }) },
  'neu: nur annehmen': { neu: true, pre: (c) => slotsOpen(c).forEach((s) => quick(c, s)) },
  'neu: annehmen und suchen': { neu: true, pre: (c) => { slotsOpen(c).forEach((s) => quick(c, s)); search(c, quick); }, week: (c) => search(c, quick) },
  'neu: verhandeln und suchen': { neu: true, pre: (c) => { slotsOpen(c).forEach((s) => talk(c, s)); search(c, talk); }, week: (c) => { search(c, talk); if (M.meetLeft(c)) c.sponsors.findIndex((s, i) => M.visit(c, i)); } },
};
if (process.env.TALK) Object.assign(T.TALK, JSON.parse(process.env.TALK)); if (process.env.MEET) Object.assign(M.MEET, JSON.parse(process.env.MEET));
const res = {};
for (const level of L.split(',').map(Number)) for (let n = 0; n < +N; n++) for (const [name, p] of Object.entries(pol)) {
  T.TALK.on = M.MEET.on = p.neu;
  const c = C.createCareer({ seed: 7000 + n * 17 });
  c.level = level; c.cash = 1e7; c.sponsors = []; c.offers = []; c.mood = ((n % 5) - 1) * 0.15; c.renewals = [];
  const rng = createRng(n * 31 + level);
  const e = ((res[name] ??= {})[level] ??= { sum: [], slots: 0, weeks: 0, term: 0, rel: 0, k: 0 });
  let start = c.cash; const W0 = c.fixtures.length;
  for (let y = 0; y < +J; y++) {
    c.round = 0; S.makeOffers(c, level); p.pre(c);
    let wins = 0, goals = 0;
    for (let r = 0; r < W0; r++) {
      if (r > 0) { M.startWeek(c); p.week?.(c); }
      c.sponsors.forEach((s, i) => { if (s.wish && !s.wish.done && W.WISHES[s.wish.kind].kind === 'tat' && r === 2) S.fulfillWish(c, i); });
      const x = rng.next(); const gf = x < 0.4 ? 2 + (rng.next() < 0.4) : x < 0.6 ? 1 : 1, ga = x < 0.4 ? (rng.next() < 0.4 ? 0 : 1) : x < 0.6 ? 1 : 2;
      wins += gf > ga; goals += gf;
      S.sponsorResult(c, gf, ga, r % 2 === 0); S.paySponsors(c); e.slots += c.sponsors.length; e.weeks++;
      c.round++; if (c.week) c.week.chat = [];
    }
    S.closeSponsors(c, { wins, goals, rank: 1 + Math.floor(rng.next() * 10), cards: 4 + Math.floor(rng.next() * 12) });
    c.history = [...(c.history ?? []), { season: c.season, pos: 1 + Math.floor(rng.next() * 10), table: Array(10).fill(0) }]; c.season++;
    if (c.mood > 0.5) c.mood = 0.5;
  }
  e.sum.push((c.cash - start) / +J);
}
const m = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const base = res['heute: annehmen'];
for (const [name, by] of Object.entries(res)) console.log(name.padEnd(28), Object.entries(by).map(([l, e]) => `${l}: ${((m(e.sum) / m(base[l].sum)) * 100).toFixed(0)} % (${(e.slots / e.weeks).toFixed(1)})`).join('  '), ' Ø', (m(Object.entries(by).map(([l, e]) => m(e.sum) / m(base[l].sum))) * 100).toFixed(1), '%');
