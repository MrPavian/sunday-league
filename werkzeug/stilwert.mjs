// Eine Spielweise mit geänderten Werten gegen die sechs anderen (unverändert), Seiten getauscht. node stilwert.mjs <Repo> <Platz> <Spielweise> <JSON der Werte> <Spiele je Paarung und Seite> <Startwert>
const [repo, id, style, over, n, from] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { STYLES, STYLE_IDS } = await import(repo + '/src/sim/tactics.js');
if (over === 'platz') (await import(repo + '/src/sim/tactics.js')).STYLE_SITES.tune = true; else Object.assign(STYLES[style], JSON.parse(over));
const pitch = PITCHES[id];
for (let i = 0; i < +n; i++)
  for (const b of STYLE_IDS) for (const flip of [0, 1]) {
    if (b === style) continue;
    const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
    (flip ? [b, style] : [style, b]).forEach((s, t) => (m.plan[t] = { ...m.plan[t], style: s }));
    m.modsCache = null;
    while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0);
    const T = m.stats.teams;
    console.log(JSON.stringify([b, m.score[flip], m.score[1 - flip], T[flip].shots, T[1 - flip].shots]));
  }
