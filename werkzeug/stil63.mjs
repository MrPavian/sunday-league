// ROADMAP 63: eine Spielweise gegen die sieben alten, Seiten getauscht. node stil63.mjs <Repo> <Spielweise> <Startwert> <Startwerte> [JSON für NEW_STYLES] [JSON für die Spielweise]
const [repo, style, from, n, tune, over] = process.argv.slice(2);
const { createMatch, matchDuration, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { STYLES, STYLE_IDS } = await import(repo + '/src/sim/tactics.js');
const { NEW_STYLES } = await import(repo + '/src/sim/newstyles.js');
const { setStyle } = await import(repo + '/src/sim/plan.js');
NEW_STYLES.on = true;
for (const [k, v] of Object.entries(JSON.parse(tune || '{}'))) Object.assign(NEW_STYLES[k], v);
Object.assign(STYLES[style], JSON.parse(over || '{}'));
const pitch = PITCHES.grossfeld;
for (let i = 0; i < +n; i++) for (const b of STYLE_IDS) for (const flip of [0, 1]) {
  if (b === style) continue;
  const m = createMatch({ seed: +from + i, pitch, human: false, duration: matchDuration(pitch) });
  (flip ? [b, style] : [style, b]).forEach((s, t) => setStyle(m, t, s));
  m.modsCache = null;
  while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0);
  const T = m.stats.teams, st = (t) => { const p = m.players.filter((q) => q.team === t && q.role !== 'gk'); return p.reduce((s, q) => s + q.stamina, 0) / p.length; };
  console.log(JSON.stringify([+from + i, b, flip, m.score[flip], m.score[1 - flip], T[flip].shots, T[1 - flip].shots, +(T[flip].possession / (T[0].possession + T[1].possession)).toFixed(3), +st(flip).toFixed(3), +st(1 - flip).toFixed(3)]));
}
