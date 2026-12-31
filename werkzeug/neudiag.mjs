// Neue Spielweisen, Diagnose: node neudiag.mjs <Repo> <Spielweise> <Spiele> <Startwert>
const [repo, style, n, from] = process.argv.slice(2);
const { createMatch, stepMatch, matchDuration } = await import(repo + '/src/sim/match.js'), { PITCHES } = await import(repo + '/src/sim/pitch.js'), { setStyle } = await import(repo + '/src/sim/plan.js');
const { NEW_STYLES, targetMan } = await import(repo + '/src/sim/newstyles.js'), { phaseOf } = await import(repo + '/src/sim/phases.js'), { attackDir } = await import(repo + '/src/sim/players.js'); NEW_STYLES.on = true;
if (process.argv[6]) Object.assign(NEW_STYLES.hunt, JSON.parse(process.argv[6]));
const pitch = PITCHES.grossfeld, sum = {}, add = (k, v) => { const e = (sum[k] ??= [0, 0]); e[0] += v; e[1]++; };
for (let g = 0; g < +n; g++) {
  const m = createMatch({ seed: +from + g, pitch, human: false, duration: matchDuration(pitch) }); setStyle(m, 0, style);
  let cur = null, lastPass = null;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (m.phase !== 'play') { cur = null; continue; }
    const s = attackDir(m, 0), b = m.ball.pos, ph = phaseOf(m, 0), c = m.log?.cur;
    if (ph === 'umschaltenGegen') {
      if (cur?.c !== c) { cur = { c, won: false }; add('Ballverluste', 1); add('Verlusthöhe', (b.x * s) / pitch.halfLength); }
      const t = m.time - c.start;
      for (const T of [1, 2, 3, 4, 5]) if (Math.abs(t - T) < 0.009) {
        const own = m.players.filter((p) => p.team === 0 && p.role !== 'gk'), d = own.map((p) => Math.hypot(p.pos.x - b.x, p.pos.z - b.z));
        add(`nach ${T} s: Leute ≤ 8 m`, d.filter((x) => x < 8).length); add(`nach ${T} s: hinter Ball`, own.filter((p) => p.pos.x * s < b.x * s).length); add(`nach ${T} s: geschickt`, own.filter((p) => m.tactics[p.id]?.cp || m.tactics[p.id]?.trap).length); add(`nach ${T} s: ≤ 18 m`, d.filter((x) => x < 18).length);
      }
    }
    if (cur && m.lastTouchTeam === 0 && c !== cur.c) { add('zurück ≤ 5 s', m.time - cur.c.start <= 5.2 ? 1 : 0); cur = null; } else if (cur && c !== cur.c) { add('zurück ≤ 5 s', 0); cur = null; }
    const ps = m.pass; if (ps && ps !== lastPass && ps.team === 0) { lastPass = ps; add('Pässe', 1); const k = m.players.find((p) => p.id === ps.kicker), r = m.players.find((p) => p.id === ps.targetId); if (k && r) { const L = Math.hypot(r.pos.x - k.pos.x, r.pos.z - k.pos.z); if (m.ball.vel.y > 1.5 && L > 18 && !ps.cross) { add('lange Bälle', 1); add('lang auf Zielspieler', r === targetMan(m, 0) ? 1 : 0); } } }
  }
  add('Tore', m.score[0]); add('Gegentore', m.score[1]); add('Schüsse', m.stats.teams[0].shots); add('Schüsse Gegner', m.stats.teams[1].shots); add('Ballbesitz', m.stats.teams[0].possession / (m.stats.teams[0].possession + m.stats.teams[1].possession));
}
const per = new Set(['Ballverluste', 'Pässe', 'lange Bälle']);
console.log(style, Object.entries(sum).map(([k, [a, c]]) => `${k} ${(per.has(k) ? a / +n : a / c).toFixed(2)}`).join(' | '));
