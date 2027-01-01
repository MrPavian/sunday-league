const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js');
const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false, duration: 300, incidents: true }); while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
