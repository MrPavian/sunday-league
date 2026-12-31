// linie.mjs <dir> <out> <Start> <n> <Teil>: Flachheit der Abwehrkette wie tests/lines.test.js, je Startwert [Start, Summe mit, n mit, Summe ohne, n ohne]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { createMatch, matchDuration, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { LINES } = await I('sim/ai.js');
const R = [], pitch = PITCHES.grossfeld;
for (let seed = +a + +part; seed < +a + +n; seed += 4) {
  const row = [seed];
  for (const on of [true, false]) {
    LINES.on = on; let sum = 0, c = 0, k = 0; const m = createMatch({ seed, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
    while (m.phase !== 'ended') {
      stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (m.phase !== 'play' || m.lastTouchTeam == null || k++ % 30) continue;
      const def = 1 - m.lastTouchTeam, s = attackDir(m, def), xs = m.players.filter((p) => p.team === def && p.role === 'def').map((p) => p.pos.x * s);
      if (m.time - (m.lostAt?.[def] ?? -99) < 3 || xs.length < 2 || m.ball.pos.x * s < -pitch.halfLength * 0.45) continue;
      sum += Math.max(...xs) - Math.min(...xs); c++;
    }
    row.push(sum, c);
  }
  R.push(row);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(R)); fs.renameSync(out + '.tmp', out);
