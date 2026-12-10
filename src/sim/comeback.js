// Aufholjagd (I4, Nutzerauftrag 2026-12-10). Schalter COMEBACK, aus = wie vorher (bitgleich).
// Befund (ROADMAP, 4 320 Ligaspiele): Die zurückliegende Mannschaft trifft nach der Pause seltener als die führende, auch bei
// gleicher Stärke (0,52 zu 0,62 Tore je 45 min). Halbzeitführung gewinnt 81 %, echt 69–74 % (Bericht 02). Gleich starke Mannschaften
// mit Poisson-Toren ohne Aufholjagd ergäben schon 75–78 % (Modell) – echt muss also die zurückliegende Mannschaft relativ mehr treffen.
// Dass der Spielstand die Laufleistung verändert, ist belegt (Überblick Lago-Peñas 2012, PMC3588697); wie stark, ist hier Spielwert.
// Teilschalter, je einzeln messen:
//   drain – Kraftverbrauch beim Laufen der zurückliegenden Mannschaft (Faktor) ab from · Spielzeit. Müdigkeit ist der stärkste
//           bekannte Hebel auf die Torzahl (docs/BALANCING-QA-23-I4I5-SPIELVERLAUF.md). Spielwert.
import { clamp } from '../core/math.js';

export const COMEBACK = { on: false, from: 0.5, max: 2, drain: 1 };

// Liegt team mit 1 bis max Toren hinten, ab from · Spielzeit (Verlängerung immer)?
export function chasing(m, team) {
  if (!COMEBACK.on || !m.score || !m.duration) return false;
  const d = m.score[1 - team] - m.score[team];
  return d >= 1 && d <= COMEBACK.max && (m.extra || clamp(m.time / m.duration, 0, 1) >= COMEBACK.from);
}

// Faktor auf den Kraftverbrauch beim Laufen (actions.js movePlayer).
export const chaseDrain = (m, p) => (COMEBACK.on && chasing(m, p.team) ? COMEBACK.drain : 1);
