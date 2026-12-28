// Wie oft zeigen die Feldspieler Gesten? node gestenzahl.mjs <Repo> <venue> <Sekunden Spielzeit> [Startwert] [Schalter an, z. B. talk]
// Zählt in der echten Spielansicht jede neu gezeigte Geste (joy.js) je Figur und Minute, ohne Tore (wie die WM-Studie, PMC12865708: taktisch 2,03, negativ 0,45, positiv 0,23 je Minute).
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const [R, venue, SEC = '240', seed = '1', T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js');
for (const k of T.split(',').filter(Boolean)) MOTION[k] = true;
const ART = { zeigen: 'taktisch', deuten: 'taktisch', call: 'taktisch', eckeArm: 'taktisch', reklamieren: 'taktisch', unschuld: 'taktisch', vor: 'taktisch', ruhig: 'taktisch', okay: 'taktisch', raus: 'taktisch', haende: 'negativ', abwinken: 'negativ', schimpfen: 'negativ', schulter: 'negativ', frust: 'negativ', geballt: 'positiv', troesten: 'positiv', abklatschen: 'positiv', klatschen: 'positiv', daumen: 'taktisch', sorry: 'Entschuldigung' };
const dt = 1 / 60, m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), view = new MatchView(new THREE.Scene(), m), t0 = Date.now();
const zahl = {}, art = {}, je = new Map(), was = new Map(), pos = {}; let sec = 0, mann = 0, viele = 0, bild = 0, dauer = 0, neu = 0;
while (sec < +SEC && m.phase !== 'ended' && Date.now() - t0 < 100000) {
  stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
  if (m.players.some((p) => p.mood === 'scorer' || p.mood === 'celebrate')) { was.clear(); continue; }
  sec += dt; bild++; let jetzt = 0;
  for (const p of m.players) {
    if (p.state === 'off') continue; mann += dt; const g = view.models.get(p.id)?.joy; const n = g && !g.on && g.name !== 'sad' ? g.name : null;
    if (n) jetzt++, (dauer += dt); if (n && was.get(p.id) !== n) { neu++; zahl[n] = (zahl[n] ?? 0) + 1; const a = ART[n] ?? 'sonst'; art[a] = (art[a] ?? 0) + 1; je.set(p.id, (je.get(p.id) ?? 0) + 1); pos[p.role] = (pos[p.role] ?? 0) + 1; }
    was.set(p.id, n);
  }
  if (jetzt >= 4) viele++;
}
const min = mann / 60, L = m.players.map((p) => ({ n: je.get(p.id) ?? 0, p })).sort((a, b) => b.n - a.n), rollen = {}; for (const p of m.players) rollen[p.role] = (rollen[p.role] ?? 0) + 1;
console.log(`${venue} ${sec.toFixed(0)} s, ${m.players.length} Spieler (${((Date.now() - t0) / 1000).toFixed(0)} s Rechenzeit): ${(neu / min).toFixed(2)} Gesten je Spieler und Minute, Dauer ${(dauer / Math.max(1, neu)).toFixed(1)} s, vier oder mehr zugleich ${((viele / bild) * 100).toFixed(1)} %`);
console.log('  ' + Object.entries(art).map(([k, v]) => `${k} ${(v / min).toFixed(2)}`).join(' · '));
console.log('  ' + Object.entries(zahl).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('  je Rolle und Minute: ' + Object.entries(rollen).map(([k, v]) => `${k} ${((pos[k] ?? 0) / v / (sec / 60)).toFixed(2)}`).join(' · '));
console.log('  meiste: ' + L.slice(0, 4).map(({ n, p }) => `${n} (${[p.role, p.captain && 'Kapitän', ...(p.traits ?? [])].filter(Boolean).join(' ')})`).join(', ') + ` · ohne Geste ${L.filter((x) => !x.n).length}`);
