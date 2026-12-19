// Flügelspiel auf dem Großfeld (I7/I14, docs/FIS-2.0-22-FLUEGEL.md). Schalter WING_PLAY, aus = wie vorher (bitgleich).
// Diagnose (200 Spiele, Großfeld N5): 8,4 Flanken je Spiel (Premier League 22,4 aus dem Spiel, Opta), nur 14,5 Ballbesitze je Spiel
// außen in den letzten 31 m – 31 % aller Ballbesitze dort. Mehr Flankenneigung (BIG_CROSS ×2,5) bringt nur 10,1 Flanken: Der Ball
// kommt zu selten auf den Flügel. Teilschalter (je einzeln messen):
//   pass  – Pass auf einen freien Mitspieler außen (|z| > WIDE_LANE) vorn (x > from · halbe Länge) zählt bonus mehr (options.js).
//   carry – Wer vorn außen den Ball hat, bleibt außen und geht zur Grundlinie, auch ohne Flügel-Stil (ai/decide.js carryIntent).
//   high  – Ball weiter vorn als at · halbe Länge (−: eigene Hälfte): Die Außen im Mittelfeld (Systemplatz |z| > 0,3 halbe Breite) stehen push m vor dem Ball
//           statt auf seiner Höhe (ai/support.js anchor; Abseitslinie wie bisher). Gemessen: nur in 23 % der Momente stand ein
//           Mitspieler außen vor dem Ball.
// Alle Werte Spielwerte.
export const WING_PLAY = { on: false, pass: true, carry: false, high: false, push: 8, at: -0.3, from: 0.2, bonus: 0.5, free: 3.5 };

export const wingOn = (m) => WING_PLAY.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
// Nur für Flügelteams (WING_TEAM, Spielwert-Schalter, aus): WING_PLAY galt für alle und kostete Tore (docs/FIS-2.0-34-FLANKE.md).
// Hier gelten die Teile von WING_PLAY (pass, high) nur für Mannschaften mit Stil „Flügelspiel“ (cross > 0,7) oder Befehl „Über außen“.
// Diagnose 2026-12-19 (40 Spiele Großfeld): Flügelteam führt den Ball außen im letzten Drittel 5,7 s je Spiel, ausgewogen 5,9 s.
export const WING_TEAM = { on: false };
export const wingFor = (m, st) => wingOn(m) || (WING_TEAM.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' && (st.cross > 0.7 || st.channel === 'wide'));
