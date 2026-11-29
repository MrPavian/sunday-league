# Balancing & Simulation QA – 6. BALANCING CHANGELOG

Alle freigegebenen und durchgeführten Änderungen am Spiel aus diesem Auftrag. Je Eintrag: Problem, Beleg, Parameter, Änderung,
Nebenwirkungen, Prüfung (Auftrag Abschnitt 10).

## 2026-11-28 – B1: Boni kappen Werte über 1 nicht mehr

- **Freigabe:** Nutzer, 2026-11-28 („Jetzt beheben“, vor Abschnitt B, weil Fehler statt Balancing).
- **Problem:** Ab Liga 5 spielte der eigene Verein deutlich schwächer als seine Stärke (Liga 9 rund 2 Tore je Spiel);
  Kaderstärke entschied auf dem Großfeld kaum (r 0,13).
- **Beleg:** `docs/BALANCING-QA-04-ATTRIBUTES.md` Abschnitt 2 (6 975 Ligaspiele, 640 Diagnosespiele).
- **Parameter:** kein Spielwert – Deckel 0,98 an sechs Stellen (Form, Berufsboni, Chemie, Kneipe, Halbzeit, Spieltagsereignis).
- **Änderung:** `sim/skill.js` bonusAttr: Deckel nur, wenn der Wert vorher höchstens 0,98 war. Schalter `BONUS_CAP.keepLift`.
- **Nebenwirkungen:** Werte unter 1 unverändert (Kleinfeld bitgleich). Höhere Ligen: eigener Verein spielt so stark, wie seine
  Werte sind – Aufstiege werden leichter als bisher. Berufsboni wirken jetzt auch bei Spielern über 1 (+0,01 bis +0,02).
- **Prüfung:** an/aus, 2 × 1 440 Spiele (Bericht 04 Abschnitt 5): r 0,13 → 0,39, Favorit ≥ 10 Punkte S 40 → 55 %.
  Tests 1 666 + 4 neue grün, Golden unverändert.

## 2026-11-29 – Freigabe Abschnitt B

- **Freigabe:** Nutzer, 2026-11-29: „Freigeben, Reihenfolge wie vorgeschlagen“ (`docs/BALANCING-QA-05-PROPOSAL.md`); Heimvorteil (V3):
  „Ja, etwa +0,3 Tore wie Poisson“.
- **Vorarbeit (kein Spielwert):** Regressionsprüfung `scripts/qa-regress.mjs` mit Basis `tests/fixtures/qa-baseline.json` (Stand vor
  V1), `docs/BALANCING-QA-10-REGRESSION.md`. `scripts/qa-extreme.mjs` nimmt eine Fall-Auswahl als 6. Argument.

## 2026-11-29 – V4: Längere Halbzeiten auf Großfeld und 9er

- **Freigabe:** Nutzer 2026-11-29 „Großfeld/9er länger (Empfohlen)“, nach Abschnitt-B-Freigabe.
- **Problem:** Torarmut auf dem Großfeld (I2): 1,6 Tore, 21 % 0:0, halb so viele Schüsse wie echt.
- **Beleg:** `docs/BALANCING-QA-12-V4-ATTACK.md` (Angriffsweg, Schussreichweite, Passweg, Flügel verworfen; Tore wachsen linear mit der
  Spieldauer bei gleicher Torquote je Schuss).
- **Parameter:** `sim/match.js` HALF_BY_PITCH grossfeld 180 s, sportplatz 165 s (Einstellung „kurz“).
- **Änderung:** Schalter `PITCH_HALVES` (an): Großfeld 300 s, 9er-Sportplatz 240 s je Halbzeit; Stadion und Tribünenplatz über base.
- **Nebenwirkungen:** Live-Spiele dort länger (10 bzw. 8 Minuten bei „kurz“); Saisonsimulation ab Liga 4 rund 40 % mehr Rechenzeit;
  mehr Pässe, Fouls und Karten je Spiel (mehr Spielzeit). Ermüdung bis 600 s unverändert geeicht.
- **Prüfung:** Ligasaisons Großfeld 1,63 → 2,52 Tore, 0:0 20,8 → 10,2 %, Remis 33 → 23 %, r unverändert 0,32; Regressionsprüfung
  meldet die gewollten Änderungen; alle Tests grün; E2E siehe Commit.
- **Verworfen (nicht im Spiel):** V1 Zonendeckung (pull 0,45 halbiert die Tore), Schussreichweite 22 m (kostet Ecken und Kopfbälle),
  Passweg relativ zur Platzlänge und stärkerer Bonus für Flügelspiel (kaum Wirkung).

