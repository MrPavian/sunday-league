// Wirkt jeder Spielerwert? Team 0 bekommt einen Wert auf 0,85, Team 1 auf 0,35 (übrige gleich); Schüsse, Pässe, Tore im Vergleich. attr.mjs <repo> <platz> <werte,> <von> <bis>
const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js');
const T0 = performance.now();
for (const k of process.argv[4].split(',')) { let d = 0, d2 = 0, n = 0, sh = 0; for (let s = +process.argv[5]; s <= +process.argv[6]; s++) for (const good of [0, 1]) { const m = createMatch({ seed: s, pitch: PITCHES[process.argv[3]], human: false, duration: 120 });
    for (const p of m.players) { for (const a of Object.keys(p.attrs)) if (typeof p.attrs[a] === 'number') p.attrs[a] = 0.6; if (k !== 'nichts') p.attrs[k] = p.team === good ? 0.85 : 0.35; }
    let g = 0, x = 0; while (m.phase !== 'ended' && g++ < 60 * 700) { stepMatch(m, undefined, 1 / 60); for (const e of m.events) 0; m.events.length = 0; } const q = m.score[good] - m.score[1 - good]; d += q; d2 += q * q; n++; sh += x; }
  const mean = d / n, se = Math.sqrt((d2 / n - mean * mean) / n); console.log(`${k}: Tordifferenz ${mean.toFixed(2)} ± ${(1.96 * se).toFixed(2)} je Spiel, Spiele ${n}, ${((performance.now() - T0) / 1000).toFixed(0)} s`); }
