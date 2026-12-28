// Antritt, Bremsen und Kurve (motion.js drive): Wer beschleunigt, stützt sich gegen die Richtung ab – beim Antritt stehen die Füße hinter dem
// Körper, beim Bremsen davor, in der Kurve außen. Nur Darstellung, Beschleunigung aus der Simulation (MatchView bodyLean).
// Vorher standen die Füße immer unter der Hüfte (Rasenplatz, 60 s: Antritt 5 statt 48 cm dahinter, Bremsen 7 cm auf der falschen Seite).
import { clamp01 } from './poses.js';

// Abstand Fuß – Hüfte hergeleitet: Damit niemand umfällt, geht die Bodenkraft durch den Schwerpunkt, also h · a / g (h = Hüfthöhe).
//   far – höchstens so weit (m): gemessen 0,30 m im Mittel beim Abbremsen, 0,39–0,44 m beim Aufsetzen (nach Harper u. a. 2022, PMC9474351).
//   steps/duty – Schritte je s und Anteil des Schrittpaars am Boden bei den ersten Schritten: 1,82 Schrittpaare je s, Kontakt 0,17–0,20 s
//   (Feldspieler, Murphy u. a. 2003, PMC3963247), ganz ab full (Anteil von g; hergeleitet: 6 m/s nach drei Schritten). Beim Bremsen
//   gleich viele Schritte (Annahme) mit längerem Kontakt.
//   reach/trail – so weit vor der Hüfte setzt der Fuß höchstens auf, so weit dahinter hebt er ab (m, aus der Beinlänge).
//   Spielwerte: front/back/side – so viel davon neigt sich der Oberkörper vor, zurück (beim Bremsen fast aufrecht), zur Seite (dazu die
//   Hüfte); hip – diesen Teil des Abstands macht die Hüfte sofort, den Rest der nächste Schritt (gebremst wird im Mittel nur 0,16 s, ein
//   Schritt dauert 0,26 s); rate – Glättung der Beschleunigung (1/s).
export const DRIVE = { far: 0.34, steps: 3.64, duty: 0.34, full: 0.4, front: 0.85, back: 0.4, side: 0.6, hip: 0.5, reach: 0.44, trail: 0.66, rate: 8 };

// ax/az = Beschleunigung in Figur-Achsen (rechts, vorn; Anteil von g). → m.drive: x/z Abstand der Füße von der Hüfte, dip Hüfte tiefer
// (Bein schräg), w Anteil der kurzen, schnellen Schritte, go nur beim Antritt.
export function planDrive(m, ax, az) {
  const D = (m.drive ??= { x: 0, z: 0, dip: 0, w: 0, go: 0 }), h = m.rest.hips[1], a = Math.hypot(ax, az), p = Math.min(DRIVE.far, h * a);
  (D.x = a ? (-p * ax) / a : 0), (D.z = a ? (-p * az) / a : 0), (D.dip = h - Math.sqrt(h * h - p * p));
  (D.w = clamp01(Math.abs(az) / DRIVE.full)), (D.go = az > 0 ? D.w : 0);
  return D;
}
