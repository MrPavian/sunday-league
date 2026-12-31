// Wo stehen die Spitzen mit „Stürmer lässt sich fallen“? node neunort.mjs <Repo> <platz> <seeds…>
const [repo, pid, ...seeds] = process.argv.slice(2);
const I = (f) => import(`${repo}/src/sim/${f}`);
const { createMatch, stepMatch } = await I('match.js'), { PITCHES } = await I('pitch.js'), { setOrder } = await I('plan.js'), { attackDir } = await I('players.js');
for (const order of [null, 'stuermer_fallen']) {
  const near = [], far = [];
  for (const seed of seeds.map(Number)) {
    const m = createMatch({ seed, pitch: PITCHES[pid], human: false }); if (order) setOrder(m, 0, 'shape', order);
    const f = m.players.filter((p) => p.team === 0 && p.role === 'fwd').sort((a, b) => Math.abs(a.home.z) - Math.abs(b.home.z) || b.attrs.passing - a.attrs.passing);
    for (let i = 0; i < 60 * 240; i++) {
      stepMatch(m, undefined, 1 / 60); m.events.length = 0;
      if (i % 60 || m.phase !== 'play' || m.log?.cur?.team !== 0 || !m.defLine) continue;
      const s = attackDir(m, 0), u = (m.ball.pos.x * s) / m.pitch.halfLength; if (u < -1 / 3) continue;
      near.push((f[0].pos.x - m.ball.pos.x) * s); if (f[1]) far.push((m.defLine[1] - f[1].pos.x) * s);
    }
    console.log(order, seed, 'Neun vor dem Ball', (near.reduce((a, b) => a + b, 0) / near.length).toFixed(1), 'zweite Spitze bis zur letzten Linie', (far.reduce((a, b) => a + b, 0) / far.length).toFixed(1), near.length); near.length = far.length = 0;
  }
}
