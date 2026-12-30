// Standards mit Aufstellen auflisten (Nummer je Art, Zeit, Ort, Mauer): node faelle.mjs <Repo> <venue> <Seeds> <Sek> <Art>
const [R, venue, seeds, secs, kind] = process.argv.slice(2), imp = (f) => import(`${R}/src/${f}`);
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'); (await imp('sim/lineup.js')).LINEUP.on = true;
for (const seed of seeds.split(',')) { const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }); let k = -1; const a = [];
  for (let i = 0; i < secs * 60; i++) { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'setpiece' && e.kind === kind) a.push(`${++k}: ${(i / 60).toFixed(0)} s x ${m.setPiece.lineup?.spot.x.toFixed(0)} z ${m.setPiece.lineup?.spot.z.toFixed(0)}${m.wallIds ? ` Mauer ${m.wallIds.length}` : ''}`); m.events.length = 0; } console.log(`Seed ${seed}: ${a.join(' | ')}`); }
