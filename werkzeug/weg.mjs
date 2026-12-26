// weg.mjs <dir> <Startwerte,…>: Schüsse, deren Schütze nicht mehr in m.players steht – was passiert im selben Schritt?
const [dir, seeds] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const { BOX_PLAY } = await I('sim/boxplay.js'), { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js');
for (const seed of seeds.split(',').map(Number)) for (const on of [false, true]) {
  BOX_PLAY.on = on; const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false });
  while (m.phase !== 'ended') {
    const vor = m.players.map((p) => p.id); stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (e.type === 'shot' && !m.players.some((q) => q.id === e.playerId)) console.log(seed, on, 't', m.time.toFixed(2), 'Schütze', e.playerId, 'vorher auf dem Platz', vor.includes(e.playerId), 'Ereignisse', m.events.map((x) => x.type + ':' + (x.playerId ?? x.outId ?? x.inId ?? '')).join(' '), 'Phase', m.phase);
    m.events.length = 0;
  }
}
