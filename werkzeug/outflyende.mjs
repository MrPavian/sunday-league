const repo = process.argv[2]; const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), P = await import(`${repo}/src/sim/pitch.js`), { createOutFly } = await import(`${repo}/src/render/outfly.js`);
for (const s of [+process.argv[3]]) { const m = createMatch({ seed: s, pitch: P.PITCHES.rasenplatz, human: false }), vel = {}, o = createOutFly(); let a = null, sp = null;
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) { stepMatch(m, undefined, 1 / 60); o.step(m); for (const e of m.events) if (e.type === 'out' && e.restart !== 'throwin') o.start(m, vel), (sp = m.setPiece); const ev = m.events.map((e) => e.type).join(); m.events.length = 0;
    if (!o.at && a) { const d = Math.hypot(a.x - m.ball.pos.x, a.y - m.ball.pos.y, a.z - m.ball.pos.z); if (d > 0.3) console.log('Seed', s, 'Abstand', d.toFixed(1), 'Phase', m.phase, m.incident?.type, sp.type, 't', sp.lineup?.t.toFixed(2), 'fertig', sp.lineup?.done, 'gleich', m.setPiece === sp, ev, JSON.stringify([a, m.ball.pos])); } a = o.at ? { ...o.at } : null; Object.assign(vel, m.ball.vel); } }

console.log('Seed', process.argv[3], 'durch');
