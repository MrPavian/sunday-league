// Schweigeminute vor dem Anpfiff (ROADMAP 79 b, match.tribute aus career/farewell.js): Beide Mannschaften stehen um den
// Mittelkreis, jede in ihrer Hälfte, Köpfe gesenkt. Nur Darstellung: main.js hält die Simulation so lange an, das Spiel
// selbst bleibt Schritt für Schritt dasselbe.
import { attackDir } from '../sim/players.js';

export const SILENCE = { hold: 8, fade: 0.4 }; // Sekunden: gerafft wie das ganze Spiel (Modell), danach kurz abblenden
const GAP = 0.9; // m bis zur Mittellinie, damit die Mannschaften nebeneinander Platz haben

// Kreis wie auf dem Rasen gezeichnet (textures.js), auf kleinen Plätzen mindestens so groß, dass niemand im anderen steht.
export const circleOf = (pitch) => Math.max(3, pitch.centerCircle ?? Math.min(5, pitch.halfWidth * 0.3));

const out = { x: 0, z: 0, yaw: 0 };
export function silencePose(match, p) {
  const team = match.players.filter((x) => x.team === p.team);
  const k = team.indexOf(p);
  const r = circleOf(match.pitch);
  const spread = Math.acos(GAP / r); // so weit reicht der Halbkreis zu beiden Seiten
  const a = team.length > 1 ? (k / (team.length - 1)) * 2 * spread - spread : 0;
  out.x = -attackDir(match, p.team) * Math.cos(a) * r;
  out.z = Math.sin(a) * r;
  out.yaw = Math.atan2(-out.x, -out.z);
  return out;
}
