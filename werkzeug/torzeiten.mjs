const [repo, venue, ...seeds] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`), { enableManager } = await import(`${repo}/src/sim/coach.js`);
for (const s of seeds) { const m = enableManager(createMatch({ seed: +s, pitch: PITCHES[venue], incidents: true })), t = []; let k = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); k++; for (const e of m.events) if (e.type === 'goal') t.push((k / 60).toFixed(1)); m.events.length = 0; }
  console.log(venue, s, m.score.join(':'), t.join(' ')); }
