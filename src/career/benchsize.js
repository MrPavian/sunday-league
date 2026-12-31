// Spielbericht: höchstens neun Auswechselspieler ab der 3. Liga (ROADMAP 11.17). Schalter BENCH_LIMIT, aus = der ganze übrige Kader sitzt auf der Bank.
//   1. und 2. Liga: 20 Namen, neun Auswechselspieler – DFL-Spielordnung, Stand 6. 3. 2026 (https://media.dfl.de/sites/2/2026/03/Spielordnung-SpOL-2026-03-06-Stand.pdf)
//   3. Liga: 20 Spieler – DFB-Durchführungsbestimmungen, § 30 (https://www.dfb.de/fileadmin/_dfbdam/282942-Heft_05_Durchfuehrungsbestimmungen_20230201.pdf)
// Darunter keine Grenze: Dort legen die Landesverbände sie fest, eine einheitliche Zahl fand sich nicht.
import { playerOf } from './career.js';
import { fitnessOf } from './fitness.js';

export const BENCH_LIMIT = { on: false, level: 10, size: 9 };
export const benchLimited = (c) => BENCH_LIMIT.on && (c.level ?? 1) >= BENCH_LIMIT.level;

// Wer auf den Spielbericht kommt: ein Ersatztorwart, dann die Stärksten. Müde zählen etwas weniger, wie bei der Startelf (career.js buildLineup).
export function reportBench(c, bench) {
  if (!benchLimited(c) || bench.length <= BENCH_LIMIT.size) return bench;
  const value = (idx) => playerOf(c, idx).rating * (0.8 + 0.2 * fitnessOf(c, idx));
  const best = [...bench].sort((a, b) => value(b) - value(a) || a - b), keeper = best.find((idx) => playerOf(c, idx).position === 'gk');
  const named = new Set([...(keeper == null ? [] : [keeper]), ...best]);
  const list = new Set([...named].slice(0, BENCH_LIMIT.size));
  return bench.filter((idx) => list.has(idx));
}
