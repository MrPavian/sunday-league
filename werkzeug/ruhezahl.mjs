// Bewegungen zwischen den Szenen (render/quiet.js) je Spieler und Minute, nur Simulation. node ruhezahl.mjs <Repo> <venue> <Sek> [seed] [Wetter Monat]
import { pathToFileURL } from 'node:url'; const [R, venue, S = '240', seed = '1', wx = '', mon = '9'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { createQuiet, HABITS } = await imp('render/quiet.js'), { applyWeather } = await imp('career/weather.js');
const pitch = wx ? applyWeather(PITCHES[venue], { id: wx, month: +mon, windDir: 1 }) : PITCHES[venue];
const m = createMatch({ seed: +seed, pitch, human: false, aiCoach: false, level: 9 }), k = createQuiet(), c = {}, was = new Map(), t0 = new Map(), full = [0, 0], cause = {}, short = []; let N = 0, cpu = 0;
for (let i = 0; i < +S * 60 && m.phase !== 'ended'; i++, N++) {
  stepMatch(m, undefined, 1 / 60); const a = performance.now(); k.feed(m); cpu += performance.now() - a; m.events.length = 0;
  for (const p of m.players) { const g = k.of(p.id), w = was.get(p.id) ?? null; if (g !== w) { if (g) (c[g] = (c[g] ?? 0) + 1), t0.set(p.id, i); else if (w) { const T = (i - t0.get(p.id)) / 60, done = T >= HABITS[w].last - 0.05; full[done ? 0 : 1]++; if (!done) { const v = Math.hypot(p.vel.x, p.vel.z), d = Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z); const why = m.phase !== 'play' ? m.phase : p.state !== 'normal' || p.mood ? 'Zustand' : v > 2.3 ? 'Tempo' : d < 14.2 ? 'Ball nah' : HABITS[w].still ? 'geht los' : 'sonst'; cause[why] = (cause[why] ?? 0) + 1; short.push(T); } } } was.set(p.id, g); }
}
const min = (N / 3600) * m.players.length, sum = Object.values(c).reduce((a, b) => a + b, 0);
console.log(`${venue} ${wx} Start ${seed}, ${(N / 60).toFixed(0)} s: ${(sum / min).toFixed(2)} je Spieler und Minute (${(sum / (N / 3600)).toFixed(1)} auf dem Platz), zu Ende ${full[0]}, abgebrochen ${full[1]}, ${((cpu / N) * 1000).toFixed(1)} µs je Schritt | Abbruch: ${JSON.stringify(cause)}, davon unter 0,5 s ${short.filter((x) => x < 0.5).length} | ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([g, n]) => `${g} ${n}`).join(', ')}`);
