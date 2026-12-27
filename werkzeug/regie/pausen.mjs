// pausen.mjs <src> <Platz> <von> <n>: Wie lange dauern Spielpausen (Anlass → Ausführung) und wie weit ist der Hauptdarsteller vom Ball entfernt?
const [dir, platz, von, n] = process.argv.slice(2); const I = (f) => import(`file://${dir}/${f}`); await I('career/career.js'); const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js');
for (let s = +von; s < +von + +n; s++) { const m = createMatch({ seed: 9100 + s, pitch: PITCHES[platz], human: false, incidents: true }); let k = 0, sp = null, t0 = 0, ph = m.phase, tp = 0, goal = null;
  while (m.phase !== 'ended' && k++ < 150000) { stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (['card', 'sub', 'injury', 'foul', 'save', 'post', 'bar', 'shot'].includes(e.type)) console.log('E', platz, e.type + (e.type === 'card' ? ':' + e.color : ''), m.phase); else if (e.type === 'goal') { goal = { id: e.scorerId, k }; console.log('E', platz, 'goal', m.phase); }
    m.events.length = 0;
    if (goal && k - goal.k === 90) { const p = m.players.find((q) => q.id === goal.id); if (p) console.log('T', platz, Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z).toFixed(1), m.phase); }
    if (m.phase !== ph) { console.log('P', platz, ph, ((k - tp) / 60).toFixed(2)); ph = m.phase; tp = k; if (ph === 'play') goal = null; }
    if (m.setPiece && m.setPiece !== sp) { sp = m.setPiece; t0 = k; } if (sp && sp.taken && t0) { console.log('S', platz, sp.type, ((k - t0) / 60).toFixed(2)); t0 = 0; } } console.log('N', platz, (k / 60).toFixed(0)); }
