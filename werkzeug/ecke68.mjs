const [repo] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(repo + '/src/sim/match.js');
const { PITCHES } = await import(repo + '/src/sim/pitch.js');
const { TASKS, starOf } = await import(repo + '/src/sim/tasks.js'); TASKS.on = true;
const { setOrder, styleOf } = await import(repo + '/src/sim/plan.js');
const { startSetPiece } = await import(repo + '/src/sim/setpieces.js');
const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
while (m.phase !== 'play') stepMatch(m, undefined, 1 / 60);
console.log('Spieler', m.players.length, 'human', m.humanTeam, 'lastTouchTeam', m.lastTouchTeam, 'star', starOf(m, 1)?.id, 'poolIndex', m.players[3].poolIndex);
const { attackDir } = await import(repo + '/src/sim/players.js');
setOrder(m, 0, 'corner', 'short'); console.log('corner', styleOf(m, 0).corner, 'dir', attackDir(m, 0), 'ends', m.ends);
startSetPiece(m, { type: 'corner', team: 0, spot: { x: attackDir(m, 0) * m.pitch.halfLength, z: m.pitch.halfWidth } });
const t = m.players.find((p) => p.id === m.setPiece.takerId); let last = '';
for (let i = 0; i < 1500; i++) { stepMatch(m, undefined, 1 / 60); const s = JSON.stringify([m.phase, m.setPiece?.taken, t.setPieceAction, t.pending?.type, t.pending?.zone, m.ball.lastAction]); if (s !== last) { console.log((i / 60).toFixed(2), s); last = s; } if (i > 1200) break; }
let n = [0, 0, 0]; for (let i = 0; i < 1800; i++) { stepMatch(m, undefined, 1 / 60); n[0]++; if (m.phase === 'play') n[1]++; if (m.lastTouchTeam === 1) n[2]++; } console.log(n, typeof m.lastTouchTeam);
