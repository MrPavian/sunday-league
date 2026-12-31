// seitenaus.mjs <Repo> <Platz> [Spiele]: Wie schnell und wie hoch geht der Ball ins Seitenaus, wie weit käme er ohne Hindernis, wie lange dauert es bis zum Aufheben?
const [repo, v, games = '3'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), P = await import(`${repo}/src/sim/pitch.js`), { stepBall } = await import(`${repo}/src/sim/ball.js`);
const pitch = P.PITCHES[v] ?? P.BUND_PITCHES[v], R = { n: 0, sp: [], h2: [], far: [], wait: [], near: 0 }, W = { ...pitch, wallX: 999, fenceZ: 999 };
for (let s = 1; s <= +games; s++) {
  const m = createMatch({ seed: s, pitch, human: false }), vel = { x: 0, y: 0, z: 0 }; let sp = null, t = 0;
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) {
    stepMatch(m, undefined, 1 / 60);
    if (sp && (m.setPiece !== sp || m.setPiece.lineup?.holder != null || m.phase !== 'setpiece')) (R.wait.push(t), (sp = null)); else if (sp) t += 1 / 60;
    for (const e of m.events) if (e.type === 'out' && e.restart === 'throwin') {
      R.n++; sp = m.setPiece; t = 0; const b = { ...structuredClone(m.ball), holder: null, noNet: true }; Object.assign(b.vel, vel); R.sp.push(Math.hypot(vel.x, vel.z)); if (b.pos.z > 0) R.near++; let h = null;
      for (let k = 0; k < 480; k++) { stepBall(b, W, 1 / 60); if (h == null && Math.abs(b.pos.z) > pitch.halfWidth + 2.2) h = b.pos.y; }
      if (h != null) R.h2.push(h); R.far.push(Math.abs(b.pos.z) - pitch.halfWidth);
    }
    m.events.length = 0; Object.assign(vel, m.ball.vel);
  }
}
const q = (a) => { const b = [...a].sort((x, y) => x - y); return [0.1, 0.5, 0.9, 1].map((p) => b[Math.min(b.length - 1, Math.floor(p * b.length))]?.toFixed(1)).join('/'); };
console.log(v.padEnd(11), 'je Spiel', (R.n / games).toFixed(1), 'nah', R.near, '| Tempo', q(R.sp), '| erreicht Bande', R.h2.length, 'von', R.n, 'Höhe dort', q(R.h2), 'über 0,9:', R.h2.filter((x) => x > 0.9).length, '| Weite frei', q(R.far), '| s bis Aufheben', q(R.wait));
