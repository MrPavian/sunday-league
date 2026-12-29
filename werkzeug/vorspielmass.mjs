// Szene vor dem Anpfiff: Dauer, kleinster Abstand, Rechenzeit des Plans je Platz. node vorspielmass.mjs <Repo>
const R = process.argv[2], imp = (f) => import(`${R}/src/${f}`), { createPrelude } = await imp('render/prelude.js'), { createMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
for (const v of Object.keys(PITCHES)) { const o = []; let ms = 0;
  for (let seed = 1; seed <= 8; seed++) { const m = createMatch({ seed, pitch: PITCHES[v], human: false }), a = performance.now(), p = createPrelude(m); ms = Math.max(ms, performance.now() - a);
    const men = [...m.players.map((q) => [q.id, q.pos]), ...(m.referee ? [['schiri', m.referee.pos]] : [])]; let t = 0, near = 9, ready = 0;
    for (; !p.done && t < 20; t += 1 / 30) { p.update(1 / 30); if (p.ready) ready ||= t; const at = men.map(([id, q]) => { const w = p.of(id, q.x, q.z, 0, 1 / 30); return w ? [w.x, w.z] : [q.x, q.z]; }); at.forEach((a, i) => at.slice(0, i).forEach((b) => (near = Math.min(near, Math.hypot(a[0] - b[0], a[1] - b[1]))))); }
    o.push([ready, t, near]); }
  const col = (k, f) => f(...o.map((x) => x[k])).toFixed(2); console.log(v.padEnd(12), 'Anstoß frei nach', col(0, Math.min), '–', col(0, Math.max), 's · alle da nach', col(1, Math.max), 's · Abstand ≥', col(2, Math.min), 'm · Plan', ms.toFixed(1), 'ms'); }
