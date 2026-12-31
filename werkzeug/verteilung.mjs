// Ganze Spiele mit und ohne Aufstellen (LINEUP), je Zeile ein Spiel: node verteilung.mjs <Repo> <venue> <von> <bis> <an|aus> >> datei
// Torart: letzter Standard derselben Mannschaft höchstens 6 s vor dem Tor.
const [R, venue, a, b, sw] = process.argv.slice(2), imp = (f) => import(`${R}/src/${f}`);
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'); (await imp('sim/lineup.js')).LINEUP.on = sw === 'an';
for (let seed = +a; seed < +b; seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, level: 8 }), o = { v: venue, s: seed, sw, n: {}, tore: {}, shots: 0, sec: 0 }; let last = null, prev = [0, 0];
  for (let i = 0; i < 60 * 3600 && m.phase !== 'ended'; i++) { stepMatch(m, undefined, 1 / 60); o.sec = i / 60;
    for (const e of m.events) { if (e.type === 'setpiece') (o.n[e.kind] = (o.n[e.kind] ?? 0) + 1), (last = { k: e.kind, team: e.team, t: m.time }); if (e.type === 'shot') o.shots++; if (e.type === 'goal') { const team = m.score[0] > prev[0] ? 0 : 1, k = last && last.team === team && m.time - last.t < 6 && last.k !== 'kickoff' ? last.k : 'spiel'; o.tore[k] = (o.tore[k] ?? 0) + 1; prev = [...m.score]; } }
    m.events.length = 0; }
  o.g = [...m.score]; o.sec = Math.round(o.sec); console.log(JSON.stringify(o));
}
