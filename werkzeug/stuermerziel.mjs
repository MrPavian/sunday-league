// ROADMAP 68: Kommt der zugestellte Stürmer seltener zum Zug? node stuermerziel.mjs <Repo> <Platz> <Spiele> <Startwert>
const [repo, id, n, from] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { setOrder } = await import(repo + '/src/sim/plan.js');
const { TASKS, starOf } = await import(repo + '/src/sim/tasks.js'); TASKS.on = true;
const pitch = PITCHES[id];
for (let i = 0; i < +n; i++) for (const told of [0, 1]) {
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) }), t = i % 2;
  if (told && !setOrder(m, t, 'watch', 'star')) throw new Error('Vorgabe passt nicht');
  const star = starOf(m, 1 - t).id; let touch = 0, all = 0, shots = 0, goals = 0, last = null, g = 0, sum = 0, k = 0;
  while (m.phase !== 'ended') {
    m.events.length = 0; stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) { if (e.type === 'shot' && (e.playerId ?? e.player ?? e.by) === star) shots++; if (e.type === 'goal' && (e.scorerId ?? e.playerId ?? e.scorer ?? e.by) === star) goals++; }
    const b = m.ball.lastTouch; if (b !== last) { last = b; const o = m.players.find((p) => p.id === b); if (o && o.team !== t && o.role !== 'gk') { all++; if (o.id === star) touch++; } }
  }
  console.log(JSON.stringify([+from + i, told, touch, all, shots, goals, m.score[1 - t]]));
}
