const [repo, venue, a, b] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`);
for (let seed = +a; seed <= +b; seed++) { const m = createMatch({ seed, pitch: PITCHES[venue], human: false }), t = [];
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'sub') t.push(+(m.time / m.duration).toFixed(2)); m.events.length = 0; }
  console.log(venue, seed, t.join(' ')); }
