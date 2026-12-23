// Aktionswahl nach Spielerwert (FIS 2.0 Folgeauftrag 6 Teil 2, Nutzerentscheid 2026-12-15 „Schuss, Pass, Dribbling nacheinander“).
// Bezug ist der Mittelwert der gleichen Rolle im Spiel: So wählt der bessere Passgeber unter den Mittelfeldspielern anders als der
// schwächere, ohne dass das Niveau (Großfeld-Werte um 0,9) oder die Rolle (Stürmer schießen besser) alles insgesamt verschiebt.
// Diagnose Pass (60 Spiele je Format, Passwert-Drittel innerhalb der Rolle): Steilpass-Anteil 5er 4,0/4,0/4,3 %, 7er 4,3/5,5/5,5 %,
// Großfeld 11,7/12,6/14,2 %; Raumgewinn je Pass fast gleich – die Wahl hängt nur über soft(Passwert) absolut am Wert.
//   PASS_PICK.risk – Steilpass: Laufduell-Grenze (Sekunden Vorsprung) verschiebt sich um risk · Abstand zum Mittel. Spielwert.
//   PASS_PICK.see  – Steilpass erkannt: Chance · (1 + see · Abstand). Spielwert.
//   PASS_PICK.open – freier Mann vorn: Abspielchance · (1 + open · Abstand). Spielwert.
import { clamp } from '../core/math.js';
import { sideMap } from '../core/sidemap.js';

// Messung (60 Spiele, Steilpass-Anteil schwach/stark nach Passwert): 9er 10,0/12,7 → 7,6/15,4 %, Großfeld 11,9/14,2 → 9,0/17,8 %,
// 5er/7er etwas; Pass-Anteil und Passquote der Starken gleich. qa-fis: Mannschaft plus/minus Steilpässe Großfeld 2,7/1,5 → 4,6/0,6;
// ausgewogen ohne Abweichung ≥ 3 SE. Nachmessung 120 Spielpaare (Tore/Schüsse/xG je Mannschaft, aus → an): 9er 1,51/14,7/1,39 →
// 1,46/15,2/1,41, Großfeld 1,39/9,9/1,25 → 1,38/10,2/1,29 – im Rauschen. Eingeschaltet (Nutzerentscheid 2026-12-15).
export const PASS_PICK = { on: true, risk: 1.5, see: 3, open: 2 };

const means = sideMap();
// Wert minus Mittel der gleichen Rolle (alle Spieler beider Teams in m.players, einmal je Spiel berechnet).
export function roleRel(m, p, attr) {
  let byKey = means.get(m);
  if (!byKey) means.set(m, (byKey = new Map()));
  const key = `${p.role}|${attr}`;
  let v = byKey.get(key);
  if (v == null) {
    const f = m.players.filter((q) => q.role === p.role);
    v = f.reduce((s, q) => s + q.attrs[attr], 0) / Math.max(1, f.length);
    byKey.set(key, v);
  }
  return p.attrs[attr] - v;
}

// Faktor 1 + k · Abstand, begrenzt 0…2; Schalter aus → 1.
export const passK = (m, p, k) => (PASS_PICK.on ? clamp(1 + k * roleRel(m, p, 'passing'), 0, 2) : 1);
export const passRisk = (m, p) => (PASS_PICK.on ? PASS_PICK.risk * roleRel(m, p, 'passing') : 0);

// Dribbelwahl nach Technik (Folgeauftrag 6 Teil 2). Diagnose (60 Spiele, Technik-Drittel innerhalb der Rolle): Pass-Anteil 5er
// 54,6/54,5/56,3 %, Dribbel-Raumgewinn 1,33/1,28/1,36 m, Verlust 17,7/17,1/14,5 % – wer technisch stark ist, behält den Ball nicht öfter.
//   press – bedrängt abspielen: Chance · (1 − press · Abstand zum Mittel der Rolle); der Starke dribbelt sich eher frei. Spielwert.
//   trick – Trick versuchen (tricks.js tryTrick): Chance · (1 + trick · Abstand). Spielwert.
// Je Schlüssel einzeln gemessen (0 = aus). press 3: Pass/Verlust im Rauschen; press 6: Pass 7er 53,8 → 49,1 %, aber Verlust
// 7er 17,0 → 20,0 %, 5er 15,8 → 17,8 % → aus. trick 6 (oberes Technik-Drittel): Tricks GF 1,4 → 2,2 %, 9er 1,8 → 2,5 %,
// 5er 1,1 → 1,6 %, Verluste unverändert; qa-fis ohne |z| ≥ 3, Tore im Rauschen. Eingeschaltet (Nutzerentscheid 2026-12-15).
export const DRIBBLE_PICK = { on: true, press: 0, trick: 6 };
export const dribbleK = (m, p, k) => (DRIBBLE_PICK.on && k ? clamp(1 + k * roleRel(m, p, 'technique'), 0, 2) : 1);
