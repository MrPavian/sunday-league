// Tiefer Block kompakt (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-13 „Beides nacheinander“). Schalter DEEP, aus = wie vorher.
// Ist-Messung (40 Spiele je Format, „ausgewogen“ mit Befehl press:tief gegen ohne Befehl, gleiche Kader und Seeds): die Kette steht
// 0,6–1,9 m tiefer, der Block wird aber länger statt kürzer (Tiefe +0,3 … +1,3 m) – die Stürmer bleiben vorn (fwdHold, Lauern auf die
// gegnerische Kette); Großfeld Gegner-xG 1,19 → 1,45.
// Mit Schalter, wenn die Mannschaft tief verteidigt (kein Pressing, line ≤ lineMax): gegen den Ball rückt der Block um den Faktor
// squeeze auf seine Grundposition zusammen (wie compact), Stürmer halten nicht vorn (kein fwdHold) und lauern nicht. Spielwerte.
// Erste Fassung (Faktor auf die Systemhöhe um die Feldmitte, Stürmer ohne fwdHold) gemessen (40 Spiele je Format und Gegner, press:tief):
// Block 2–13 m kürzer, Gegner-xG −0,03 … −0,36, aber die Kette stand 1–4 m höher statt tiefer und eigene Tore sanken (Großfeld
// 1,12 → 0,78). Nachgeschärft: zusammenschieben auf ref (Systemhöhe der Abwehr, −0,55 … −0,66 in den Formationen, hergeleitet),
// keepFwd – die Spitze behält ihr fwdHold (Konter), lauert aber nicht.
export const DEEP = { on: false, lineMax: -0.05, squeeze: 0.8, ref: -0.6, keepFwd: true };

// Verteidigt die Mannschaft mit diesen Werten tief (st aus plan.js styleOf)?
export const deepBlock = (st) => DEEP.on && !st.press && !st.pressZone && st.line <= DEEP.lineMax;
