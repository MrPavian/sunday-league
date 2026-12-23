// Kontaktfläche des Fußes (Realism Spec 2.0 Kap. 6, docs/AUDIT-REALISM-2.0.md 4b, Nutzerauftrag 2026-12-22): Welcher Fuß und welche Fläche
// den Ball trifft, folgt aus der Lage – kein eigener Zufall, kein Trainerbefehl. Schuss und Pass merken sich beides am Spieler
// (p.kickSide, p.kickSurf); das ist nur eine Notiz für die Darstellung und ändert das Spiel nicht.
//   innen      – Innenseite: flache, genaue Bälle (Normalfall)
//   innenspann – angeschnitten: Flanken, lange Bälle, Freistoß über die Mauer
//   spann      – Vollspann: harte Schüsse, Befreiungsschläge, scharfe Pässe
//   aussen     – Außenrist: kurzer Ball zur Seite des Schussfußes, ohne den Körper zu drehen
//   hacke      – kurzer Ball nach hinten, wenn ein Gegner dran ist
//   picke      – Spitze: Abschluss im Gewühl, keine Zeit zum Ausholen
// Bezug Häufigkeit (Pässe, EM 2012, Mitschke/Milani 2014, https://lida.sport-iat.de/dfb/Record/4034768?lng=en): Innenseite 59,6 %,
// Innenspann 14,6 %, Spann 9,1 %, übrige (Außenrist, Zehen, Kopf …) 16,7 %. Alle Grenzen in SURF sind Spielwerte.
//
// Schalter FOOT, an seit 2026-12-22 (Nutzerentscheid; Messung docs/AUDIT-REALISM-2.0.md 4b), aus = bitgleich. spin – die Drehrichtung von Flanke und Freistoß folgt aus Fuß und Fläche statt aus dem Zufall:
// Der Rechtsfuß dreht den Ball mit dem Innenspann nach links, der Linksfuß nach rechts, der Außenrist umgekehrt.
// effect – die Fläche wirkt auf Tempo (nur Schuss) und Streuung (FOOT_FX). Kein Abzug für den schwachen Fuß: Profis nutzen ihn selten,
// aber nicht schlechter (Carey u. a. 2001, https://pubmed.ncbi.nlm.nih.gov/11695507); für Amateure kein Messwert gefunden.
import { footOf } from './habits.js';

export const FOOT = { on: true, spin: true, effect: true };

// Wirkung je Fläche im Verhältnis zum Vollspann. HERGELEITET aus Sterzing u. a. (19 erfahrene Spieler,
// https://ojs.ub.uni-konstanz.de/cpa/article/view/3241/3043): Höchsttempo Vollspann 103, Innenspann 101, Innenseite 90 km/h; Abweichung
// beim genauen Schuss 46 / 40 / 29 cm. Außenrist, Picke, Hacke: Spielwerte (die Picke ist ungenauer als der Spann, ebd.; Zahlen dazu
// nicht gefunden). speed, aim – Tempo und Streuung beim Schuss; pass – Streuung beim Pass (Passtempo bleibt).
export const FOOT_FX = {
  speed: { innen: 0.87, innenspann: 0.98, spann: 1, picke: 0.93 },
  aim: { innen: 0.63, innenspann: 0.86, spann: 1, picke: 1.27 },
  pass: { innen: 0.63, innenspann: 0.86, spann: 1, aussen: 1, hacke: 1.3 },
};
// Mittel dieser Verhältnisse je Platz nach den Anteilen im Spiel (14–24 Spiele je Platz, 225–958 Schüsse, 2026-12-22). Geteilt durch
// dieses Mittel bleiben Tempo und Streuung im Schnitt wie geeicht. Je Platz, weil im Hinterhof 81 % der Schüsse mit der Innenseite
// kommen, auf dem Großfeld 23 %: Mit einem Mittel für alle fielen auf den vier kleinsten Plätzen 0,25–0,67 Tore je Spiel weniger.
export const FOOT_MEAN = {
  hinterhof: { speed: 0.88, aim: 0.75, pass: 0.79 },
  parkplatz: { speed: 0.91, aim: 0.75, pass: 0.76 },
  park: { speed: 0.91, aim: 0.74, pass: 0.78 },
  ascheplatz: { speed: 0.93, aim: 0.77, pass: 0.77 },
  rasenplatz: { speed: 0.95, aim: 0.85, pass: 0.74 },
  sportplatz: { speed: 0.96, aim: 0.87, pass: 0.73 },
  grossfeld: { speed: 0.97, aim: 0.88, pass: 0.71 },
  halle: { speed: 0.91, aim: 0.76, pass: 0.75 },
};
// Faktor auf die geeichten Werte in actions.js; ohne Schalter 1.
export function footFx(what, surf, pitch) {
  if (!(FOOT.on && FOOT.effect)) return 1;
  return (FOOT_FX[what][surf] ?? 1) / (FOOT_MEAN[pitch.base ?? pitch.id] ?? FOOT_MEAN.rasenplatz)[what];
}

// other – so weit (m) liegt der Ball auf der Seite des schwachen Fußes, bis er ihn nimmt (wie render/reactions.js WEAK_FOOT);
// Winkel in Grad zwischen Blick und Ballrichtung, d in m, v in m/s, near – nächster Gegner in m.
export const SURF = {
  other: 0.3,
  hacke: { angle: 135, d: 8, near: 2 },
  aussen: { from: 35, to: 110, d: 12, v: 14 },
  spannPass: 19,
  picke: { near: 1.2, d: 9 },
  innenShot: 14, // bis hier (m vor dem Tor) wird mit der Innenseite platziert
  innenspannShot: 20, // bis hier mit dem Innenspann, darüber mit dem Vollspann
  hardPenalty: 0.75, // Elfmeter ab dieser Kraft mit dem Spann statt mit der Innenseite
};

// Schussfuß (1 rechts, −1 links): der starke, außer der Ball liegt deutlich auf der anderen Seite. Rechts = (−facing.z, facing.x).
export function footFor(p, ball) {
  const strong = footOf(p);
  const lateral = (ball.pos.x - p.pos.x) * -p.facing.z + (ball.pos.z - p.pos.z) * p.facing.x;
  return lateral * strong < -SURF.other ? -strong : strong;
}

// Winkel (Grad) der Ballrichtung zum Blick, positiv = zur Seite des Schussfußes.
export function kickAngle(facing, dir, foot) {
  const right = dir.x * -facing.z + dir.z * facing.x;
  return (Math.atan2(right * foot, dir.x * facing.x + dir.z * facing.z) * 180) / Math.PI;
}

// Fläche beim Pass zu einem Mitspieler (ins Blaue geklärt wird mit dem Spann, actions.js). d – Entfernung zum Ziel; v – Tempo.
export function passSurface({ angle, d, v, near, lofted = false }) {
  if (lofted) return 'innenspann';
  if (Math.abs(angle) > SURF.hacke.angle && d < SURF.hacke.d && near < SURF.hacke.near) return 'hacke';
  if (angle > SURF.aussen.from && angle < SURF.aussen.to && d < SURF.aussen.d && v < SURF.aussen.v) return 'aussen';
  return v >= SURF.spannPass ? 'spann' : 'innen';
}

// Fläche beim Schuss. d – Entfernung zum Tor; over – Bogen über die Mauer; placed – Elfmeter in Ruhe.
export function shotSurface({ power, d, near, over = false, placed = false }) {
  if (over) return 'innenspann';
  if (placed) return power > SURF.hardPenalty ? 'spann' : 'innen';
  if (near < SURF.picke.near && d < SURF.picke.d) return 'picke';
  // Nach Entfernung, nicht nach Kraft: Die Kraft liegt im Spiel fast immer hoch (84 % der Schüsse über 24 m/s, 8 Spiele Großfeld).
  return d < SURF.innenShot ? 'innen' : d < SURF.innenspannShot ? 'innenspann' : 'spann';
}

// Geplante Fläche vor dem Kontakt (nur fürs Ausholen der Figur): Richtung und Tempo stehen da noch nicht fest.
export function plannedSurface(a, goalD) {
  if (a?.type === 'shoot') return shotSurface({ power: a.power ?? 0.5, d: goalD, near: Infinity, over: !!a.overWall, placed: !!a.placed });
  return a?.lofted ? 'innenspann' : 'innen';
}

// Drehsinn für ball.spin (positiv = Bahn biegt nach rechts ab, zu (−vel.z, vel.x)): Der Innenspann zieht den Ball vom Schussfuß weg.
export const spinSign = (foot, surf) => (surf === 'aussen' ? foot : -foot);
