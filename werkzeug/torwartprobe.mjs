const [repo, id] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const plan = await import(repo + '/src/sim/plan.js'); plan.SMALL_ORDERS.on = true;
const { attackDir } = await import(repo + '/src/sim/players.js');
const m = createMatch({ seed: 100, pitch: PITCHES[id], human: false, duration: matchDuration(PITCHES[id]) });
console.log(plan.setOrder(m, 0, 'shape', 'torwart'), JSON.stringify(plan.styleOf(m, 0)));
const gk = m.players.find((p) => p.team === 0 && p.role === 'gk'); let c = { own: 0, set: 0, hold: 0, half: 0, all: 0 }, max = 0, tot = 0;
while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; tot++; const s = attackDir(m, 0), b = m.ball, own = m.players.find((p) => p.id === b.lastTouch)?.team === 0;
  c.own += own; c.set += !!m.setPiece; c.hold += !!b.holder; c.half += b.pos.x * s > 0; c.all += own && !m.setPiece && !b.holder && b.pos.x * s > 0; max = Math.max(max, gk.pos.x * s + PITCHES[id].halfLength); }
console.log(tot, c, 'weitester Weg vor der Linie', max.toFixed(1));
