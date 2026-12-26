// strafraum.mjs <dir> <out> <Start> <n> <Teil>: Anteil der Schüsse aus dem Strafraum wie tests/strafraum.test.js, je Startwert [Start, ohne: im, alle, mit: im, alle]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const { BOX_PLAY, inArea } = await I('sim/boxplay.js'), { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js');
const R = [];
for (let seed = +a + +part; seed < +a + +n; seed += 4) {
  const row = [seed];
  for (const on of [false, true]) {
    BOX_PLAY.on = on; let k = 0, inn = 0; const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false });
    while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { if (e.type !== 'shot') continue; const p = m.players.find((q) => q.id === e.playerId); if (!p) continue; k++; inn += inArea(m, p.pos, attackDir(m, p.team)); } m.events.length = 0; }
    row.push(inn, k);
  }
  R.push(row);
}
fs.writeFileSync(out + '.tmp', JSON.stringify(R)); fs.renameSync(out + '.tmp', out);
