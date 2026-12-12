// Spielphilosophie (FIS 2.0 Folgeauftrag 2, Team Intelligence; Nutzerentscheid 2026-12-12 „Ballbesitz-Philosophie“).
// Schalter PHIL, aus = wie vorher (bitgleich). Der Stil wird zur Mannschaftsabsicht mit dem Ball: Er lenkt Passwahl und Risiko,
// keine starren Bewegungsbefehle und kein Erfolgsbonus.
// Diagnose (qa-fis, gleiche Kader und Seeds, Stil gegen „ausgewogen“): Kurzpass hat 50 % Ballbesitz wie „ausgewogen“ und eine um
// 2–7 Punkte schlechtere Passquote. Ursache: Kurzpass spielt öfter ab (passRate 1,6), aber ohne Risikowert (risk 0 wie „ausgewogen“)
// und mit mehr Zug nach vorn (forward 0,065 statt 0,05) – also öfter und genauso riskant. Konter hält den Ball kaum kürzer (−1,5 bis
// −2,4 Punkte Ballbesitz).
// Wirkung je Stil (Spielwerte), je Teil einzeln messbar:
//   risk – Passrisiko wie der Befehl „sicher“/„aggressiv“ (plan.js NEUTRAL.risk, −1 … +1): Gefahr im Passweg und am Empfänger
//          zählt bei der Passwahl mehr (options.js riskK) und unter Druck wird weniger abgespielt (ai/decide.js).
//   fwd  – Faktor auf den Zug nach vorn bei der Passwahl (STYLES.forward): Kurzpass spielt eher quer und zurück, Konter eher steil.
//   keep – sicherer Pass statt Dribbling in den Gegner, wenn vorn kein Raum ist (possess.js POSSESS.keep), nur für diesen Stil.
import { STYLES } from './tactics.js';

// Gemessen (100 gepaarte Spiele je Format und Stil, Test B gegen „ausgewogen“):
//   risk + fwd – Kurzpass Ballbesitz +1,0 bis +2,0 Punkte, aber Schüsse −1,6 bis −2,7 und xG −0,22 bis −0,35 (passiv);
//                Konter ohne Gewinn, Passquote 7er/Großfeld −1,4/−1,8. Bleiben aus.
//   keep       – Chance 1,0, Raum 9 m: Pässe je Ballbesitz +0,15 bis +0,57 (sicher), Ballbesitz +0,5 bis +3,0 Punkte,
//                Passquote 5er +7,7, Chancen fast gleich. Eingeschaltet (Nutzerentscheid 2026-12-12).
export const PHIL = {
  on: true,
  risk: false, fwd: false, keep: true, keepK: 1, keepSpace: 9, // keepK/keepSpace wie POSSESS.k/space, hier je Stil schärfbar
  styles: {
    kurzpass: { risk: -0.7, fwd: 0.6, keep: true },
    konter: { risk: 0.5, fwd: 1.4, keep: false },
  },
};

// Grundwerte des Stils mit Philosophie (für plan.js planMods/planTarget). Ohne Schalter unverändert.
export function philBase(style, base) {
  const ph = PHIL.on ? PHIL.styles[style] : null;
  if (!ph) return base;
  const out = { ...base };
  if (PHIL.risk && ph.risk != null) out.risk = ph.risk;
  if (PHIL.fwd && ph.fwd != null) out.forward = (STYLES[style]?.forward ?? base.forward) * ph.fwd;
  return out;
}

// Spielt diese Mannschaft nach ihrer Philosophie sicher statt ins Dribbling, wenn vorn kein Raum ist?
export const philKeep = (m, team) => PHIL.on && PHIL.keep && !!PHIL.styles[m.plan?.[team]?.style]?.keep;
