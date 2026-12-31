// Eine Mannschaft beherrscht ihre Spielweise nur zu k, beide spielen dieselbe. node spielidee.mjs <Repo> <Platz> <Spielweise> <k|-> <Spiele> <Startwert> [pull] [err]
const [repo, id, style, k, n, from, pull, err] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js'), { setStyle } = await import(repo + '/src/sim/plan.js'), { DRILL } = await import(repo + '/src/sim/drilled.js');
DRILL.on = true; if (pull) DRILL.pull = +pull; if (err) DRILL.err = +err;
const pitch = PITCHES[id];
for (let i = 0; i < +n; i++) for (const t of k === '-' ? [0] : [0, 1]) {
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
  if (k !== '-') m.teams[t].drill = { [style]: +k };
  for (const s of [0, 1]) setStyle(m, s, style);
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  const T = m.stats.teams, P = (m.log?.passes ?? []).filter((x) => x.team === t);
  console.log(JSON.stringify([+from + i, t, m.score[t], m.score[1 - t], T[t].shots, T[1 - t].shots, +(T[t].possession / (T[0].possession + T[1].possession)).toFixed(3), P.length, P.filter((x) => x.done).length]));
}
