// Wie attr.mjs, dazu Passquote und Ballbesitz aus der Spielanalyse; Spiellänge des Platzes oder angegeben. attr2.mjs <repo> <platz> <wert> <von> <bis> <dauer>
const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js'); const k = process.argv[4], dur = +process.argv[7];
let d = 0, d2 = 0, n = 0; const P = [[0, 0], [0, 0]];
for (let s = +process.argv[5]; s <= +process.argv[6]; s++) for (const good of [0, 1]) { const m = createMatch({ seed: s, pitch: PITCHES[process.argv[3]], human: false, duration: dur });
  for (const p of [...m.players, ...(m.bench ?? []).flat()]) { if (!p?.attrs) continue; for (const a of Object.keys(p.attrs)) if (typeof p.attrs[a] === 'number') p.attrs[a] = 0.6; p.attrs[k] = p.team === good ? 0.85 : 0.35; }
  let g = 0; while (m.phase !== 'ended' && g++ < 60 * 900) { stepMatch(m, undefined, 1 / 60); m.events.length = 0; } const q = m.score[good] - m.score[1 - good]; d += q; d2 += q * q; n++;
  const T = m.an.teams; for (const t of [0, 1]) { const i = t === good ? 0 : 1; P[i][0] += T[t].passOk ?? 0; P[i][1] += T[t].pass ?? 0; }
}
const mean = d / n, se = Math.sqrt((d2 / n - mean * mean) / n); console.log(`${process.argv[3]} ${k}: Tordifferenz ${mean.toFixed(2)} ± ${(1.96 * se).toFixed(2)}, Spiele ${n}, Pässe gut ${P[0]} schwach ${P[1]} Quote ${(100 * P[0][0] / P[0][1]).toFixed(0)} % gegen ${(100 * P[1][0] / P[1][1]).toFixed(0)} %`);
