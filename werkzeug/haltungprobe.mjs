// Was bewirkt jede Wahl am Schreibtisch im Schnitt? node haltungprobe.mjs <Repo> [Ausgabe.json]
import { writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2], m = (f) => import(`file://${d}/src/career/${f}.js`);
const [C, L, D, P, M, CL, PZ] = await Promise.all(['career', 'deskmatters', 'desk', 'pyramid', 'clubchange', 'clublife', 'platz'].map(m));
const { MATTERS, price } = L;
const coach = { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 14, sex: 'w' }], mode: 'president' };
const bases = [];
for (const level of [1, 3, 5, 7, 9, 11, 12]) for (const round of [2, 9]) {
  const c = C.createCareer({ seed: level * 7 + round, leagueSize: 20, coach });
  if (level > 1) { const l = P.ensureLeagues(c)[level]; M.moveTo(c, l[Math.floor(l.length / 2)].id, level); }
  c.cash = price(c, 200); D.desk(c); c.round = round; c.mood = 0; CL.clubLife(c).neighbors = 0; CL.clubLife(c).supporters = 20;
  c.hired ??= { id: 1, name: 'Kurt Probe', first: 'Kurt', last: 'Probe', happy: 50, salary: price(c, 1), quality: 0.5, reputation: 50, persona: 'ruhig', age: 50, since: 1, style: 'konter' };
  if (c.board) c.board.trust = 50; c.desk.due = [];
  bases.push({ level, json: JSON.stringify(c) });
}
const sense = (c) => ({ cash: c.cash / price(c, 1), youth: c.desk.growth.youth, team: c.desk.growth.team, happy: c.hired?.happy ?? 0, mood: c.mood ?? 0, nb: CL.clubLife(c).neighbors, fans: CL.clubLife(c).supporters, pitch: PZ.hasGround(c) ? PZ.platz(c).cond : 0, trust: c.board?.trust ?? 0 });
const ctxs = {}, out = {}, errs = {};
const fits = (x, lv) => lv >= (x.from ?? 1) && lv <= (x.to ?? 12);
const rng = (c) => D.deskRng(c, 5);
function probe(id, base, ctx) {
  const x = MATTERS[id];
  return x.options.map((o) => {
    const odds = o.run.odds ?? [{ w: 1, run: o.run }]; let sum = null, tot = 0;
    for (const e of odds) {
      const c = JSON.parse(base.json); C.registerCustomPlayers?.(c);
      if (e.if && !e.if(c, ctx)) continue;
      const w = Math.max(0, typeof e.w === 'function' ? e.w(c, ctx) : e.w ?? 1); if (!w) continue;
      const a = sense(c); e.run(c, ctx, rng(c)); const b = sense(c);
      for (const s of c.desk.due ?? []) (ctxs[s.id] ??= []).push([base, s.ctx]);
      sum ??= Object.fromEntries(Object.keys(a).map((k) => [k, 0])); tot += w; for (const k in a) sum[k] += (b[k] - a[k]) * w;
    }
    const cost = o.cost ? price(JSON.parse(base.json), o.cost) / price(JSON.parse(base.json), 1) : 0;
    if (sum) { for (const k in sum) sum[k] = sum[k] / tot; sum.cost = cost; sum.lasts = o.lasts ?? 0; }
    return sum;
  });
}
const add = (id, base, ctx) => { try { (out[id] ??= []).push({ level: base.level, v: probe(id, base, ctx) }); } catch (e) { (errs[id] ??= []).push(`${base.level}: ${e.message}`); } };
for (const [id, x] of Object.entries(MATTERS)) { if (x.step) continue; for (const base of bases) { if (!fits(x, base.level) || (out[id]?.length ?? 0) >= 4) continue; const c = JSON.parse(base.json); let ctx = null; try { ctx = x.needs(c, rng(c)); } catch (e) { (errs[id] ??= []).push('needs ' + e.message); } if (ctx) add(id, base, ctx); } }
for (let k = 0; k < 6; k++) for (const [id, x] of Object.entries(MATTERS)) if (x.step && !out[id] && ctxs[id]) for (const [base, ctx] of ctxs[id].slice(0, 3)) add(id, base, ctx);
console.log('ohne Messung:', Object.keys(MATTERS).filter((id) => !out[id]).join(' ')); console.log('Fehler:', Object.entries(errs).filter(([id]) => !out[id]).map(([id, e]) => `${id}: ${e[0]}`).join('\n'));
const all = Object.values(out).flatMap((r) => r.flatMap((x) => x.v.filter(Boolean)));
for (const k of Object.keys(all[0])) { const a = all.map((v) => Math.abs(v[k])).filter((v) => v > 1e-9).sort((p, q) => p - q); console.log(k.padEnd(6), 'kommt vor', a.length, 'Mitte', a[a.length >> 1]?.toPrecision(3), '90 %', a[Math.floor(a.length * 0.9)]?.toPrecision(3)); }
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out));
