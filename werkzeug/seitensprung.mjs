// seitenflug.mjs <Repo> <Platz> [Spiele]: gezeigter Ball nach dem Seitenaus (OUTSIDE an): getroffen, drüber, Sprünge, Dauer, Abstand am Ende, weiteste Stelle.
const [repo, v, games = '3', show = '0'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), P = await import(`${repo}/src/sim/pitch.js`), { createOutFly, OUTSIDE, sideStop } = await import(`${repo}/src/render/outfly.js`);
OUTSIDE.on = true;
const pitch = P.PITCHES[v] ?? P.BUND_PITCHES[v], R = { n: 0, hit: 0, open: 0, over: 0, jump: 0, dur: [], gap: [], far: [], top: [], inner: 0 }; let shown = 0;
for (let s = 1; s <= +games; s++) {
  const m = createMatch({ seed: s, pitch, human: false }), vel = { x: 0, y: 0, z: 0 }; let hits = 0, cur = null, log = []; const o = createOutFly(() => hits++);
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) {
    stepMatch(m, undefined, 1 / 60); o.step(m); let on = false;
    for (const e of m.events) if (e.type === 'out' && e.restart === 'throwin') (hits = 0), o.start(m, vel), (on = !!o.at);
    m.events.length = 0; const a = o.at;
    if (on) (R.n++, (cur = { t: 0, top: 0, far: 0, last: { ...a }, w: sideStop(pitch, Math.sign(a.z), a.x + vel.x / Math.max(1, Math.abs(vel.z)) * 1.5) }), (log = [`Tempo ${Math.hypot(vel.x, vel.z).toFixed(1)}`]));
    if (cur && a) {
      const d = Math.hypot(a.x - cur.last.x, a.z - cur.last.z) * 60; cur.t += 1 / 60; if (cur.t > 0.5) cur.top = Math.max(cur.top, d); if (d > 40) R.jump++;
      cur.far = Math.max(cur.far, Math.abs(a.z) - pitch.halfWidth); cur.last = { ...a }; if (i % 8 === 0) log.push(`${(Math.abs(a.z) - pitch.halfWidth).toFixed(1)}/${a.y.toFixed(1)}/${a.x.toFixed(1)}`);
    } else if (cur) {
      R.dur.push(cur.t); R.far.push(cur.far); R.top.push(cur.top); R.gap.push(Math.hypot(cur.last.x - m.ball.pos.x, cur.last.y - m.ball.pos.y, cur.last.z - m.ball.pos.z)); if (hits) R.hit++; if (!cur.w) R.open++; else if (cur.far > cur.w.off) R.over++;
      if (shown++ < +show) console.log(cur.w ? `Hindernis ${cur.w.off.toFixed(1)}/${cur.w.h}` : 'frei', log.join(' ')); if (R.gap.at(-1) > 0.6) console.log('SPRUNG', s, R.gap.at(-1).toFixed(2), JSON.stringify(m.setPiece?.lineup ? { t: m.setPiece.lineup.t, up: m.setPiece.lineup.up, done: m.setPiece.lineup.done, max: 1 } : m.phase), log.slice(-6).join(' '), 'Ball', m.ball.pos.x.toFixed(1), (Math.abs(m.ball.pos.z) - pitch.halfWidth).toFixed(1), 'Dauer', cur.t.toFixed(2)); cur = null;
    }
    Object.assign(vel, m.ball.vel);
  }
}
const q = (a) => { const b = [...a].sort((x, y) => x - y); return [0.1, 0.5, 0.9, 1].map((p) => b[Math.min(b.length - 1, Math.floor(p * b.length))]?.toFixed(1)).join('/'); };
console.log(v.padEnd(12), 'n', R.n, 'getroffen', R.hit, 'frei', R.open, 'drüber', R.over, 'Sprünge', R.jump, '| Weite', q(R.far), '| Dauer', q(R.dur), '| Tempo zurück', q(R.top), '| Abstand am Ende', q(R.gap));
