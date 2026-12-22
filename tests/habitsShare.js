// Messschleife für tests/habits.test.js („Wer nach innen zieht …“): je Seed ein Spiel auf dem Rasenplatz, gezählt werden Dribblings
// der „nach innen“-Spieler auf der Seite ihres schwachen Fußes und davon die zur Mitte. Als Worker-Thread gestartet (workerData
// { on, seeds }) zählt sie ihren Teil der Seeds; der Test verteilt die Seeds auf mehrere Threads und zählt zusammen.
// Jedes Spiel ist für sich deterministisch, daher ist die Summe dieselbe wie nacheinander gerechnet – nur schneller.
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { footOf, HABITS, habitsOf } from '../src/sim/habits.js';
import { createMatch, matchDuration, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { WIDE_LANE } from '../src/sim/ai.js';

export function countInward(on, seeds) {
  let n = 0;
  let inward = 0;
  try {
    for (const seed of seeds) {
      const pitch = PITCHES.rasenplatz;
      HABITS.on = true;
      const m = createMatch({ seed, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
      const ins = m.players.filter((q) => habitsOf(q).includes('nachinnen'));
      HABITS.on = on;
      let k = 0;
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        if (m.phase !== 'play' || k++ % 6) continue;
        for (const q of ins) {
          if (m.ball.lastTouch !== q.id || m.ball.lastAction !== 'dribble' || !q.dribbleDir) continue;
          const s = attackDir(m, q.team);
          const goalX = s * pitch.halfLength;
          if (Math.abs(q.pos.z) < pitch.halfWidth * WIDE_LANE || Math.abs(goalX - q.pos.x) > pitch.halfLength * HABITS.insideFrom) continue;
          if (Math.sign(q.pos.z * s) !== -footOf(q)) continue; // Seite des schwachen Fußes: links ist z·s < 0
          n++;
          if (q.dribbleDir.z * -Math.sign(q.pos.z) > 0.25) inward++;
        }
      }
    }
  } finally {
    HABITS.on = true;
  }
  return { n, inward };
}

if (!isMainThread && workerData?.habitsShare) parentPort.postMessage(countInward(workerData.on, workerData.seeds));
