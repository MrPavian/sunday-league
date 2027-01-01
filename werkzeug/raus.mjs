// Verletzte, die runter müssen: Wo liegen sie beim Wechsel, wie lange nach der Verletzung? node raus.mjs <Repo> <Platz> <Spiele>
const [repo, venue = 'grossfeld', n = 30] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`).then(async (m) => ({ ...m }));
const { PITCHES } = await import(`${repo}/src/sim/pitch.js`);
let hurt = 0, rows = [];
for (let s = 1; s <= +n; s++) {
  const m = createMatch({ pitch: PITCHES[venue], seed: s, human: false, duration: 480 });
  const last = new Map();
  for (let i = 0; i < 60 * 900 && m.phase !== 'ended'; i++) {
    for (const p of m.players) if (p.mustLeave) last.set(p.id, { x: p.pos.x, z: p.pos.z, st: p.state, k: p.knock.kind, t: p.knock.time });
    m.events.length = 0; stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) { if (e.type === 'injury') hurt++; if (e.type === 'sub' && e.forced && last.has(e.outId)) { const l = last.get(e.outId); rows.push([s, l.k, (m.time - l.t).toFixed(1), l.st, l.x.toFixed(0), l.z.toFixed(0), m.phase].join(' ')); } }
  }
}
console.log('Verletzungen', hurt, 'Wechsel', rows.length); console.log(rows.join('\n'));
