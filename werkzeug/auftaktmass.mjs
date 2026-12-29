// Auftaktsprung des Torwarts: Wie viel Zeit liegt zwischen Schuss (Ereignis), sichtbarem Treffer und Absprung zur Parade? node auftaktmass.mjs <Repo> <venue> <Seeds,…> <Sekunden>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const [R, venue, seeds = '1', secs = '120'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { attackDir } = await imp('sim/match.js'), { toHit } = await imp('render/player/strike.js');
if (process.argv[6]) (await imp('render/player/motion.js')).MOTION[process.argv[6]] = true; const rows = [], q = (a, w) => { const y = [...a].sort((x, z) => x - z); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))] : NaN; };
for (const s of seeds.split(',')) {
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m); view.handleEvents(m); m.events.length = 0;
  const lead = new Map(); let open = [];
  for (let i = 0; i < +secs * 60 && m.phase !== 'ended'; i++) {
    for (const p of m.players) lead.set(p.id, p.pending?.type === 'shoot' || view.models.get(p.id)?.kickPrep > 0.05 ? (lead.get(p.id) ?? 0) + 1 : 0);
    const before = new Map(lead); stepMatch(m, undefined, 1 / 60); view.handleEvents(m); const ev = [...m.events]; m.events.length = 0; view.sync(m, 1 / 60);
    for (const e of ev) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) {
      const p = m.players.find((x) => x.id === e.playerId), gk = m.players.find((x) => x.role === 'gk' && x.team !== p?.team); if (!p || !gk) continue;
      const S = view.models.get(p.id).strike, gm = view.models.get(gk.id), gx = attackDir(m, p.team) * m.pitch.halfLength;
      const r = { i, type: e.type, lead: before.get(p.id), hit: S ? toHit(S) : -1, d: Math.hypot(gx - p.pos.x, p.pos.z), ready: gm.readyK, wide: gm.wideK, sp: Math.hypot(gk.vel.x, gk.vel.z), up: null, end: null, gk: gk.id, sp2: m.setPiece?.type ?? '' };
      rows.push(r); open.push(r);
    }
    open = open.filter((r) => { const gm = view.models.get(r.gk); if (r.up == null && (gm.save?.up || m.players.find((x) => x.id === r.gk)?.diveAnim > 0)) r.up = (i - r.i) / 60; return r.up == null && i - r.i < 90; });
  }
}
const f = (a) => [0.1, 0.25, 0.5, 0.75, 0.9].map((w) => q(a, w).toFixed(2)).join(' / ');
console.log(venue, rows.length, 'Schüsse, davon Kopfbälle', rows.filter((r) => r.type === 'header').length);
console.log('  Entfernung 10/25/50/75/90 %', f(rows.map((r) => r.d)), 'm · Vorlauf (Bilder)', f(rows.map((r) => r.lead)), '· Ereignis → Treffer', f(rows.map((r) => r.hit)), 's');
const u = rows.filter((r) => r.up != null); console.log('  Parade bei', u.length, '· Ereignis → Absprung', f(u.map((r) => r.up)), 's · Treffer → Absprung', f(u.filter((r) => r.hit >= 0).map((r) => r.up - r.hit)), 's');
console.log('  Bereit beim Schuss (readyK)', f(rows.map((r) => r.ready)), '· breit', f(rows.map((r) => r.wide)), '· Tempo des Torwarts', f(rows.map((r) => r.sp)), 'm/s');
