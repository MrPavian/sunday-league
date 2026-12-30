// Standards: spielt, bis alle an ihrem Platz stehen (sim/lineup.js), damit ein Test wie im Spiel erst danach nachsieht. Ohne Aufstellen
// (LINEUP.on = false) stehen alle sofort, dann passiert hier nichts.
import { stepMatch } from '../src/sim/match.js';

export const unterwegs = (m) => !!m.setPiece?.lineup && !m.setPiece.lineup.done;
export function aufgestellt(m, step = () => stepMatch(m, undefined, 1 / 60)) {
  while (unterwegs(m)) step();
  return m;
}
