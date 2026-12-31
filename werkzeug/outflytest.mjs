// outflytest.mjs <Repo> <Platz> [Spiele]: Gezeigter Ball nach dem Toraus: Zaun getroffen, höchstes Tempo auf dem Rückweg, Sprung beim Ende, Ball im Tor?
const [repo, v, games = '5', show = '0'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), P = await import(`${repo}/src/sim/pitch.js`), { createOutFly, ballFence, OUTFLY } = await import(`${repo}/src/render/outfly.js`);
const pitch = P.PITCHES[v] ?? P.BUND_PITCHES[v], F = ballFence(pitch), fx = pitch.halfLength + F.off, R = { n: 0, hit: 0, over: 0, top: [], gap: [], dur: [], inGoal: 0, jump: 0, beyond: 0 }; let shown = 0;
for (let s = 1; s <= +games; s++) {
  const m = createMatch({ seed: s, pitch, human: false }), vel = { x: 0, y: 0, z: 0 }; let hits = 0, cur = null, log = []; const o = createOutFly(() => hits++);
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) {
    stepMatch(m, undefined, 1 / 60); o.step(m); let on = false;
    for (const e of m.events) if (e.type === 'out' && e.restart !== 'throwin') (o.start(m, vel), (on = !!o.at), (hits = 0));
    m.events.length = 0; const a = o.at;
    if (on) (R.n++, (cur = { t: 0, top: 0, over: false, last: { ...m.ball.pos }, goal: 0, far: 0 }), (log = []));
    if (cur && a) {
      const d = Math.hypot(a.x - cur.last.x, a.z - cur.last.z) * 60; cur.t += 1 / 60; if (hits || cur.over || a.y > 99) cur.top = Math.max(cur.top, d); if (Math.abs(a.x) > fx) cur.over = true; if (d > 45) R.jump++;
      if (Math.abs(a.x) > pitch.halfLength + 0.15 && Math.abs(a.x) < pitch.halfLength + P.NET_DEPTH && Math.abs(a.z) < pitch.goalHalfWidth && a.y < pitch.goalHeight) cur.goal++;
      cur.far = Math.max(cur.far, Math.abs(a.x) - fx); cur.last = { ...a }; if (i % 6 === 0) log.push(`${(Math.abs(a.x) - pitch.halfLength).toFixed(1)}/${a.y.toFixed(1)}/${a.z.toFixed(1)}`);
    } else if (cur) {
      R.top.push(cur.top); R.dur.push(cur.t); R.gap.push(Math.hypot(cur.last.x - m.ball.pos.x, cur.last.y - m.ball.pos.y, cur.last.z - m.ball.pos.z)); if (hits) R.hit++; if (cur.over) R.over++; if (cur.goal) R.inGoal++; if (cur.goal || shown++ < +show) console.log(cur.goal ? 'IM TOR' : '', log.join(' ')); cur = null;
    }
    Object.assign(vel, m.ball.vel);
  }
}
const q = (a, p) => (a = [...a].sort((x, y) => x - y))[Math.min(a.length - 1, Math.floor(p * a.length))]?.toFixed(1);
const t3 = (a) => [0.5, 0.95, 1].map((p) => q(a, p)).join('/');
console.log(v.padEnd(18), 'n', R.n, 'Zaun', R.hit, 'drüber/daneben', R.over, 'im Tor', R.inGoal, 'Sprünge', R.jump, '| Dauer', t3(R.dur), '| Tempo zurück', t3(R.top), '| Abstand am Ende', t3(R.gap));
