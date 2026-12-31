// Jede Spielweise gegen jede andere auf einem Platz, Seiten getauscht. node stilplatz.mjs <Repo> <Platz> <Spiele je Paarung und Seite> <Startwert> → je Spiel eine Zeile JSON
const [repo, id, n, from] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { STYLE_IDS } = await import(repo + '/src/sim/tactics.js');
const pitch = PITCHES[id], ids = STYLE_IDS;
for (let i = 0; i < +n; i++)
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
    [a, b].forEach((s, t) => (m.plan[t] = { ...m.plan[t], style: s }));
    m.modsCache = null;
    while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0);
    const T = m.stats.teams, P = m.log?.passes ?? [];
    const side = (t) => { const p = P.filter((x) => x.team === t); return [T[t].shots, +(T[t].possession / (T[0].possession + T[1].possession)).toFixed(3), p.length, p.filter((x) => x.done).length]; };
    console.log(JSON.stringify([a, b, m.score[0], m.score[1], ...side(0), ...side(1)]));
  }
