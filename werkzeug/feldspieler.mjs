const { createMatch } = await import(process.argv[2] + '/src/sim/match.js');
const { PITCHES } = await import(process.argv[2] + '/src/sim/pitch.js');
const m = createMatch({ seed: 4, pitch: PITCHES.grossfeld ?? Object.values(PITCHES)[0] });
const p = m.players[3];
console.log(Object.keys(p).filter((k) => /age|trait|look|id|name|female|captain|pool/i.test(k)).map((k) => k + '=' + JSON.stringify(p[k])?.slice(0, 120)).join('\n'));
