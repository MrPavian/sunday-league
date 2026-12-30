// Aufstellen bei Standards (sim/lineup.js): Dauer je Art, längster Weg, bleibt jemand übrig? node lineupmass.mjs <Repo> <venue> <Seeds> <Sek> [aus]
const [R, venue, seeds, secs, off] = process.argv.slice(2), imp = (f) => import(`${R}/src/${f}`);
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { LINEUP } = await imp('sim/lineup.js'); LINEUP.on = !off;
const D = {}, q = (a, p) => (a.sort((x, y) => x - y), a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(1) : '-'); let wait = 0, games = 0, goals = 0, clock = 0;
for (const seed of seeds.split(',')) { const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }); games++; let cur = null, prev = null;
  for (let i = 0; i < secs * 60 * 3 && m.time < secs; i++) { stepMatch(m, undefined, 1 / 60);
    const ev = m.events.find((e) => e.type === 'setpiece'); m.events.length = 0;
    if (ev) cur = D[ev.kind] ??= { n: 0, t: [], far: [], box: [], late: 0 }, cur.n++, cur.t.push(0), cur.far.push(Math.max(0, ...(m.setPiece.lineup?.men ?? []).map((w) => w.d)));
    if (m.phase === 'setpiece' && cur) (cur.t[cur.t.length - 1] += 1 / 60), (wait += 1 / 60);
    if (cur && prev === 'setpiece' && m.phase === 'play' && m.setPiece?.type === 'freekick' && m.wallIds) { const g = Math.sign(m.ball.pos.x) * m.pitch.halfLength, L = m.pitch.halfLength * 0.32, inBox = (p) => p.role !== 'gk' && Math.abs(p.pos.x - g) < L; cur.box.push(m.players.filter((p) => p.team === m.setPiece.team && inBox(p)).length + ':' + m.players.filter((p) => p.team !== m.setPiece.team && inBox(p)).length); }
    if (m.setPiece?.lineup?.t > LINEUP.max && !m.setPiece.lineup.seen) (m.setPiece.lineup.seen = 1), cur.late++;
    prev = m.phase; if (m.phase === 'ended') break; } clock += m.time; goals += m.score[0] + m.score[1]; }
console.log(`${venue} ${off ? 'aus' : 'an'}: ${games} Spiele, ${goals} Tore, Pausen ${(wait / clock * 480).toFixed(0)} s je 8 min Spielzeit`);
for (const [k, d] of Object.entries(D)) console.log(`  ${k.padEnd(9)} ${String(d.n).padStart(3)} · Pause Median ${q(d.t, 0.5)} / 90 % ${q(d.t, 0.9)} / max ${q(d.t, 1)} s · weitester Weg Median ${q(d.far, 0.5)} / max ${q(d.far, 1)} m · Zeit abgelaufen ${d.late}${d.box.length ? ' · Strafraum (An:Ab) ' + d.box.slice(0, 12).join(' ') : ''}`);
