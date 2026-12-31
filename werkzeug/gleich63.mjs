// Zwei Stände bitgleich? node gleich63.mjs <Repo A> <Repo B> <Spielweise>
const [a, b, style] = process.argv.slice(2), out = [];
for (const R of [a, b]) { const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'), { PITCHES } = await import(R + '/src/sim/pitch.js'), { setStyle } = await import(R + '/src/sim/plan.js'), { NEW_STYLES } = await import(R + '/src/sim/newstyles.js'); NEW_STYLES.on = true;
  const m = createMatch({ seed: 9, pitch: PITCHES.grossfeld, human: false, duration: 200 }); setStyle(m, 0, style); while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0); out.push(JSON.stringify([m.score, m.ball.pos, m.players.map((p) => p.pos)])); }
console.log(style, out[0] === out[1] ? 'bitgleich' : 'ANDERS');
