// Springt beim Aufstellen jemand? Größter Weg eines Spielers in einem Schritt, je Spielort und Standard. Aufruf: node ewsprung.mjs <Repo> <venue> <Seeds> <ab>
const [repo, venue, n = '10', from = '1'] = process.argv.slice(2);
const { createMatch, stepMatch, matchDuration } = await import(`${repo}/src/sim/match.js`).then(async (a) => ({ ...a, matchDuration: a.matchDuration ?? (await import(`${repo}/src/sim/pitch.js`)).matchDuration }));
const { PITCHES } = await import(`${repo}/src/sim/pitch.js`);
const { LINEUP } = await import(`${repo}/src/sim/lineup.js`);
LINEUP.on = true;
const by = {}, jumps = [];
for (let seed = +from; seed < +from + +n; seed++) {
  const pitch = PITCHES[venue], m = createMatch({ seed, pitch, human: false, duration: matchDuration(pitch) });
  let pos = new Map(), last = null;
  for (let i = 0; i < 60 * 1500 && m.phase !== 'ended'; i++) {
    const L0 = m.setPiece?.lineup, was = L0 && !L0.done ? L0.t : null, sp = m.setPiece;
    pos = new Map(m.players.map((p) => [p.id, { ...p.pos }]));
    const bx = { ...m.ball.pos };
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    if (was == null || m.setPiece !== sp) continue;
    const r = (by[sp.type] ??= { n: 0, late: 0, max: 0, t: [] });
    if (last !== sp) (r.n++, (last = sp));
    for (const p of m.players) {
      const o = pos.get(p.id), d = o ? Math.hypot(p.pos.x - o.x, p.pos.z - o.z) : 0;
      if (d > 0.4) (jumps.push([seed, sp.type, p.role, +d.toFixed(1), +was.toFixed(1)]), (r.max = Math.max(r.max, d)));
    }
    if (sp.lineup.t > 9 && !sp.said) (sp.said = 1), console.log('lang', seed, sp.type, sp.lineup.t.toFixed(1), JSON.stringify(sp.lineup.men.filter((w) => !w.there).map((w) => { const p = m.players.find((q) => q.id === w.id); return [p.role, p.state, +Math.hypot(w.x - p.pos.x, w.z - p.pos.z).toFixed(1)]; })));
    if (sp.lineup.done) (r.t.push(sp.lineup.t), sp.lineup.t > LINEUP.max && r.late++);
  }
}
for (const [k, r] of Object.entries(by)) console.log(venue, k.padEnd(9), 'n', r.n, 'Notbremse', r.late, 'Sprung max', r.max.toFixed(1), 'Dauer Mittel', (r.t.reduce((a, b) => a + b, 0) / r.t.length).toFixed(1), 'max', Math.max(...r.t).toFixed(1));
console.log(jumps.length, JSON.stringify(jumps.slice(0, 14)));
