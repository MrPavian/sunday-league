// Nachspielzeit (I5 Torverteilung, Nutzerauftrag 2026-12-10). Schalter STOPPAGE, aus = wie vorher (bitgleich).
// Die Spieluhr steht bei Unterbrechungen (match.js), beide Hälften sind gleich lang. Echt dauert die zweite Hälfte länger:
// Premier League 2016/17 im Schnitt 7:59 min Nachspielzeit je Spiel, davon 2,9 min in der ersten Hälfte (ESPN-Auswertung,
// https://africa.espn.com/football/story/_/id/37479362/why-premier-league-more-stoppage-goals-other-top-leagues) – also etwa
// 5,1 min in der zweiten (hergeleitet). Mit Schalter bleibt die Gesamtspielzeit gleich, aber die Pause kommt beim Anteil
// (45 + h1) / (90 + h1 + h2) der Spielzeit; die Minutenanzeige zeigt zur Pause trotzdem 45 (minute.js).
// Messung (scripts/fis-diag/leaddiag.mjs, 400 Spielpaare je Format): Tore nach der Pause 9er 47 → 51 % (sicher), Großfeld 47 → 52 %,
// 5er/7er unverändert; Tore je Spiel gleich. Eingeschaltet (Nutzerentscheid 2026-12-11).
export const STOPPAGE = { on: true, h1: 2.9, h2: 5.1 };

// Anteil der Spielzeit, an dem die erste Hälfte endet.
export const halfSplit = () => (STOPPAGE.on ? (45 + STOPPAGE.h1) / (90 + STOPPAGE.h1 + STOPPAGE.h2) : 0.5);
