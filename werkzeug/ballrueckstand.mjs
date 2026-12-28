// Wo ist der GEZEIGTE Ball, wenn ihn der Nächste berührt, der Torwart hält, er im Tor ist oder an den Pfosten geht? Abstand zum Ball der Simulation (m).
// node ballrueckstand.mjs <Repo> <venue> <Seeds,…> <Sekunden> [Schalter,…]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds = '1,2', secs = '60', T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js'); for (const k of T.split(',')) if (k) MOTION[k] = true;
const G = {}, dt = 1 / 60, pc = (x, w) => { const y = x.filter(Number.isFinite).sort((p, q) => p - q); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))] : NaN; };
for (const seed of seeds.split(',')) {
  const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), P = new THREE.Vector3(); view.handleEvents(m); m.events.length = 0;
  let touch = null, kick = -9;
  for (let i = 0; i < +secs * 60 && m.phase !== 'end'; i++) {
    const phase = m.phase; stepMatch(m, undefined, dt); const ev = m.events.map((e) => e.type); view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
    view.ball.getWorldPosition(P); const d = Math.hypot(P.x - m.ball.pos.x, P.y - m.ball.pos.y, P.z - m.ball.pos.z), T = (i - kick) / 60, S = (k) => T < 1.5 && (G[k] ??= []).push([d, T, seed, i]);
    if (m.ball.lastTouch !== touch) S(m.players.find((p) => p.id === m.ball.lastTouch)?.role === 'gk' ? 'Torwart am Ball' : 'nächster Spieler');
    for (const e of ev) if (['save', 'goal', 'post', 'block', 'deflect'].includes(e)) S('Ereignis ' + e);
    touch = m.ball.lastTouch; if (ev.includes('shot') || ev.includes('pass')) kick = i;
  }
}
console.log(venue, T || 'aus'); for (const [k, L] of Object.entries(G).sort()) console.log(k.padEnd(18), String(L.length).padStart(4), '· Abstand 50/75/90/100 %', [0.5, 0.75, 0.9, 1].map((w) => (pc(L.map((x) => x[0]), w) * 100).toFixed(0)).join('/'), 'cm · Zeit nach dem Abspiel 5/50 %', [0.05, 0.5].map((w) => pc(L.map((x) => x[1]), w).toFixed(2)).join('/'), 's · über 30 cm', L.filter((x) => x[0] > 0.3).length, '· weiteste', L.sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => `${(x[0] * 100).toFixed(0)}cm nach ${x[1].toFixed(2)}s`).join(', '));
