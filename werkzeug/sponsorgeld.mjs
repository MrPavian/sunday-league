// Einnahmen je Verhandlungsweise: node sponsorgeld.mjs <Repo> <Karrieren je Liga>
import { pathToFileURL } from 'node:url';
const [repo, N = '60'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), S = await at('career/sponsors.js'), T = await at('career/sponsortalk.js'), W = await at('career/sponsorwish.js');
const weeks = (c) => c.fixtures.length;
const PG = 0.5; // Annahme: Saisonziel wird in der Hälfte der Fälle erreicht
// Wert eines Vertrags in Prozent des ersten Angebots je Saison (Wochengeld + halber Bonus − Kosten der Zusage)
const val = (c, s) => s.weekly * weeks(c) + PG * s.bonus - (s.wish?.promised ? W.wishCost(s.wish, s.weekly) : 0);
const pol = {
  'heute: annehmen': (c) => { S.acceptSponsor(c, 0); },
  'heute: nachverhandeln': (c) => { const id = c.offers[0].id, slot = c.offers[0].slot; S.negotiate(c, 0); const i = c.offers.findIndex((o) => o.slot === slot); if (i >= 0) S.acceptSponsor(c, i); },
  'neu: annehmen': (c) => { T.openTalk(c, 0); T.signTalk(c, 0); },
  'neu: gierig (+40 %)': (c) => talk(c, (o) => ({ weekly: o.weekly * 1.4, term: 1, bonus: o.bonus })),
  'neu: +20 % bis zum Ende': (c) => talk(c, (o) => ({ weekly: o.weekly * 1.2, term: 1, bonus: o.bonus }), 9),
  'neu: +15 %, 2 Runden, Argumente': (c) => talk(c, (o) => ({ weekly: o.weekly * 1.15, term: 1, bonus: o.bonus }), 2, true),
  'neu: überlegt (Wunsch, Argumente)': (c) => talk(c, (o) => ({ weekly: o.weekly * 1.2, term: 1, bonus: o.bonus, wish: T.favoursFor(c, o)[0] }), 2, true),
  'neu: Bonus verdoppeln': (c) => talk(c, (o) => ({ weekly: o.weekly * 1.05, term: 1, bonus: o.bonus * 2 }), 2, true),
  'neu: allwissend': (c) => { const o = c.offers[0]; T.openTalk(c, 0); best(c, o); let b = null; for (const wish of [null, ...T.favoursFor(c, o)]) for (const bonus of [o.bonus, o.bonus * 2]) for (const exclusive of [false, true]) { const d = T.cleanDeal(c, o, { weekly: 1, term: 1, bonus, wish, exclusive }); d.weekly = Math.floor(T.limitFor(c, o, d) * 10) / 10; const v = val(c, { ...d, wish: d.wish ? { ...W.newWish(o, c.season, d.wish), promised: true } : null }); if (!b || v > b.v) b = { v, d }; } T.propose(c, 0, b.d); T.signTalk(c, 0); },
};
function best(c, o) { const eff = T.argsFor(o).map((id) => ({ id, e: T.ARGS[id].w[o.trait] * T.argFacts(c, o, id).v })).sort((a, b) => b.e - a.e); for (const x of eff.slice(0, T.TALK.args)) if (x.e > 0.35) T.argue(c, 0, x.id); }
function talk(c, want, rounds = 9, args = false) {
  const slot = c.offers[0].slot;
  for (let guard = 0; guard < 3; guard++) {
    const i = c.offers.findIndex((x) => x.slot === slot);
    if (i < 0) return;
    const o = c.offers[i];
    if (i > 0) { c.offers.splice(i, 1); c.offers.unshift(o); }
    T.openTalk(c, 0);
    if (args) best(c, o);
    let r = null;
    const w = want(o);
    for (let k = 0; k < rounds; k++) { r = T.propose(c, 0, w); if (r !== 'counter') break; if (o.talk.patience <= 1 && rounds < 9) break; }
    if (r === 'gone') continue;
    T.signTalk(c, 0);
    return;
  }
}
const lvl = [1, 2, 3, 5, 8, 11];
const out = {};
for (const level of lvl) for (let n = 0; n < +N; n++) {
  const base = C.createCareer({ seed: 5000 + n * 13 });
  base.level = level;
  base.mood = ((n % 5) - 1) * 0.15; // −0,15 … +0,45
  if (n % 3) base.history = [{ season: 0, pos: 1 + (n % 10), table: Array(12).fill(0) }];
  base.sponsors = []; base.offers = [];
  S.makeOffers(base, level);
  if (n % 2) base.offers[0].renew = true, base.offers[0].seasons = 1 + (n % 4), base.offers[0].rel = 70;
  const o0 = base.offers[0];
  const v0 = o0.weekly * weeks(base) + PG * o0.bonus;
  for (const [k, f] of Object.entries(pol)) {
    const c = structuredClone(base);
    f(c);
    const s = c.sponsors[0];
    const e = (out[k] ??= { n: 0, v: 0, list: [], lost: 0, by: {} });
    e.n++;
    const v = s ? val(c, s) / v0 : 0;
    if (!s) e.lost++; else if (s.id !== o0.id) e.other = (e.other ?? 0) + 1;
    e.v += v; e.list.push(v);
    (e.by[level] ??= []).push(v);
  }
}
const m = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const [k, e] of Object.entries(out)) { e.list.sort((a, b) => a - b); console.log(k.padEnd(36), `Ø ${(m(e.list) * 100).toFixed(1)} %`, `10/50/90 %: ${[0.1, 0.5, 0.9].map((q) => (e.list[Math.floor(q * (e.n - 1))] * 100).toFixed(0)).join('/')}`, `ohne Vertrag ${e.lost}, anderer ${e.other ?? 0} von ${e.n}`, '| je Liga', lvl.map((l) => (m(e.by[l]) * 100).toFixed(0)).join(' ')); }
