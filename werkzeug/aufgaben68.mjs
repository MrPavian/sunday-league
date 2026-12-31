// ROADMAP 68: eine Vorgabe auf einem Platz, dieselben Startwerte ohne Vorgabe. node aufgaben68.mjs <Repo> <Platz> <Gruppe:Wert|takers|-> <Spiele> <Startwert>
const [repo, id, order, n, from] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const plan = await import(repo + '/src/sim/plan.js');
const { TASKS, starOf } = await import(repo + '/src/sim/tasks.js'); TASKS.on = true;
const pitch = PITCHES[id];
for (let i = 0; i < +n; i++) for (const t of [0, 1]) {
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
  m.players.forEach((p, k) => (p.poolIndex = 1000 + k));
  if (order === 'takers') { // fester Schütze: Elfmeter und Freistoß der beste Schütze mit Technik, Ecke der beste Passgeber
    const men = m.players.filter((p) => p.team === t && p.role !== 'gk'), top = (f) => men.reduce((a, b) => (f(b) > f(a) ? b : a)).poolIndex;
    m.takers = [null, null]; m.takers[t] = { penalty: top((p) => p.attrs.shooting + 0.5 * p.attrs.technique), freekick: top((p) => p.attrs.shooting + 0.5 * p.attrs.technique), corner: top((p) => p.attrs.passing + 0.5 * p.attrs.technique) };
  } else if (order !== '-') { const [g, v] = order.split(':'); if (!plan.setOrder(m, t, g, v)) throw new Error('Vorgabe passt nicht'); }
  // Tore und Schüsse je Standard: höchstens 12 s nach der Ausführung, ohne neuen Standard dazwischen. sp: Ecke, Freistoß, Elfmeter.
  const sp = { corner: [0, 0, 0], freekick: [0, 0, 0], penalty: [0, 0, 0] }; let cur = null, at = 0, k = 0, g0 = 0, s0 = 0, touch = 0, all = 0, last = null;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); k++; m.events.length = 0;
    const q = m.setPiece, star = starOf(m, 1 - t), b = m.ball.lastTouch;
    if (q && q !== cur && q.team === t && sp[q.type]) { cur = q; at = Infinity; sp[q.type][0]++; g0 = m.score[t]; s0 = m.stats.teams[t].shots; }
    else if (q && q !== cur && !q.taken) { if (cur && m.score[t] > g0) sp[cur.type][2]++; if (cur && m.stats.teams[t].shots > s0) sp[cur.type][1]++; cur = null; }
    if (cur) { if (at === Infinity && cur.taken) at = k; if (k - at > 720) { if (m.score[t] > g0) sp[cur.type][2]++; if (m.stats.teams[t].shots > s0) sp[cur.type][1]++; cur = null; } }
    if (b !== last) { last = b; const o = m.players.find((p) => p.id === b); if (o && o.team !== t && o.role !== 'gk') { all++; if (o.id === star?.id) touch++; } }
  }
  const T = m.stats.teams;
  console.log(JSON.stringify([+from + i, t, m.score[t], m.score[1 - t], T[t].shots, T[1 - t].shots, +(T[t].possession / (T[0].possession + T[1].possession)).toFixed(3), ...sp.corner, ...sp.freekick, ...sp.penalty, touch, all]));
}
