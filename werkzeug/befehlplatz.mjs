// Ein Befehl auf einem Platz: Mannschaft t spielt ihn das ganze Spiel, dieselben Startwerte ohne Befehl. node befehlplatz.mjs <Repo> <Platz> <Gruppe:Wert|-> <Spiele> <Startwert>
const [repo, id, order, n, from, over] = process.argv.slice(2); // over: {"gap":…,"tire":…} für Mann gegen Mann
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const plan = await import(repo + '/src/sim/plan.js');
if (plan.SMALL_ORDERS) plan.SMALL_ORDERS.on = true;
if (over) { const o = JSON.parse(over), { MAN_MARK } = await import(repo + '/src/sim/manmark.js'); if (o.gap) MAN_MARK.man.gap = o.gap; if (o.tire) plan.SMALL_ORDERS.tire = o.tire; }
const pitch = PITCHES[id], [g, v] = order.split(':');
for (let i = 0; i < +n; i++) for (const t of [0, 1]) {
  if (order === '-' && t && !process.env.SYS) continue;
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
  if (process.env.SYS && !plan.setSystem(m, t, process.env.SYS)) throw new Error('Grundordnung passt nicht'); // SYS=4-3-3: Mannschaft t spielt diese Grundordnung
  if (order !== '-' && !plan.setOrder(m, t, g, v)) throw new Error('Befehl passt nicht');
  const gk = m.players.find((p) => p.team === t && p.role === 'gk'), s0 = () => Math.sign(gk.home?.x ?? 0);
  let board = 0, up = 0, far = 0, k = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { if (e.type === 'bandenpass' && m.players.find((p) => p.id === e.playerId)?.team === t) board++; } m.events.length = 0; k++; if (Math.abs(gk.pos.x) < pitch.halfLength * 0.6) up++; }
  const power = (x) => { const q = m.players.filter((p) => p.team === x && p.role !== 'gk'); return q.reduce((a, p) => a + p.stamina, 0) / q.length; }; // Kraft der Feldspieler am Ende
  const T = m.stats.teams, P = (m.log?.passes ?? []).filter((x) => x.team === t);
  console.log(JSON.stringify([+from + i, t, m.score[t], m.score[1 - t], T[t].shots, T[1 - t].shots, +(T[t].possession / (T[0].possession + T[1].possession)).toFixed(3), P.length, P.filter((x) => x.done).length, board, +(up / k).toFixed(3), +power(t).toFixed(4), +power(1 - t).toFixed(4)]));
}
