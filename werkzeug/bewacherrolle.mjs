// Rolle ihres Besten je Startwert: node bewacherrolle.mjs <Repo> <Platz>
const [repo, id] = process.argv.slice(2);
const { createMatch, matchDuration } = await import(repo + '/src/sim/match.js'), { PITCHES } = await import(repo + '/src/sim/pitch.js'), { starOf } = await import(repo + '/src/sim/tasks.js');
const out = {};
for (let s = 20000; s < 20100; s++) { const m = createMatch({ seed: s, pitch: PITCHES[id], human: false, duration: matchDuration(PITCHES[id]) }); for (const t of [0, 1]) { const p = starOf(m, 1 - t); out[`${s},${t}`] = [p.role, p.job ?? p.fineRole ?? p.spec ?? '', +(p.formationEntry?.x ?? 0).toFixed(2), +(p.formationEntry?.z ?? 0).toFixed(2)]; } }
console.log(JSON.stringify(out));
