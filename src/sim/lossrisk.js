// Konterrisiko in der Passwahl (Audit P1 Punkt 6, Essenz-Papier Kap. 10.2 Nutzenfunktion, docs/TAKTIK-KERN-11-KONTERRISIKO.md).
// Schalter LOSS_RISK, an seit 2026-12-25 (Nutzerentscheid), aus = wie vorher (bitgleich). Nur Großfeld.
// Diagnose (200 Spiele): Je Spiel gehen 3,4 flache Pässe im eigenen Drittel und 16,4 im Mittelfeld durch einen zugestellten Weg oder zu
// einem gedeckten Mitspieler, obwohl ein anderer sicher frei steht; davon gehen rund 30 % verloren, von den sicheren rund 11 %. Die
// Passwahl (options.js) wog das Risiko überall gleich, egal wie gefährlich der Ballverlust an der Stelle ist.
//   k    – Abzug je Einheit Verlustgefahr (actions.js passRisk plus mark · Deckung am Ziel) mal Gefahr des Ortes (lossDanger). Spielwert.
//   mark – Gewicht der Deckung am Ziel (0 = frei ab 2,5 m, 1 = Gegner steht am Mann). Spielwert.
//   zone – Gefahr im eigenen Drittel [zentral, außen]: Anteil der Fehlpässe, nach denen der Gegner binnen 10 s schießt (Spiel, 200 Spiele:
//          53/24 %), zentral = 1. Echt gleiche Reihenfolge: 15/8 % (StatsBomb Open Data, 80 Spitzenspiele). Bis zur Mittellinie
//          auslaufend, davor 0: Vorsicht auch im Mittelfeld kostete Tore (2,77 → 2,64, 1.600 Spiele).
import { clamp } from '../core/math.js';
import { attackDir } from './players.js';

export const LOSS_RISK = { on: true, k: 8, mark: 0.5, zone: [1, 0.46] };
export const lossOn = (m) => LOSS_RISK.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';

// Gefahr (0 … 1), wenn Mannschaft team den Ball an der Stelle (x, z) verliert.
export function lossDanger(m, team, x, z) {
  const adv = (x * attackDir(m, team)) / m.pitch.halfLength; // −1 eigene Torlinie … +1 gegnerische
  const w = clamp((Math.abs(z) / m.pitch.halfWidth - 0.4) / 0.3, 0, 1); // zentral bis 0,4, außen ab 0,7 der halben Breite
  const [mid, side] = LOSS_RISK.zone;
  return (mid + (side - mid) * w) * clamp(-1.5 * adv, 0, 1); // voll ab der Mitte des eigenen Drittels (−2/3)
}
