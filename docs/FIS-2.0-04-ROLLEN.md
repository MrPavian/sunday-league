# FIS 2.0 – Schritt 4: Feinrollen (`sim/roles.js`)

Stand 2026-12-03. Nutzerauftrag „weiter“. Konzept: `docs/FIS-2.0-01-ARCHITEKTUR.md` Abschnitt 4, Entscheid E3 (alle Formate).

## A. Problem
Die Engine kennt nur vier Grundrollen (gk/def/mid/fwd). Aufgaben wie „AV hinterläuft, Sechser sichert ab, Achter in den Halbraum“
(Masterprompt Teil F) lassen sich damit nicht ausdrücken.

## B. Ist-Zustand
`p.role` und `p.formationEntry` (Platz in der Formation, `match.js`, `plan.js setSystem`, `squad.js`). `position.js`: „Außen/Zentrum
unterscheidet die Formation nicht“.

## C. Lösung
`teamRoles(m, team)` → `Map id → { role, side }`, rein abgeleitet aus Grundrolle und `formationEntry`, nie gespeichert:

| Rolle | Regel (Spielwerte, `ROLES`) |
|---|---|
| TW | Torwart |
| IV / AV | ab vier Verteidigern die beiden äußeren AV, sonst alle IV |
| FL | Mittelfeld mit \|z\| ≥ 0,5 |
| 6 / 8 / 10 | zentrales Mittelfeld nach Tiefe: hinterste 6, ab 0,08 davor 10, dazwischen 8; alle auf einer Höhe → 8 |
| MS / FS | Sturm, \|z\| ≥ 0,45 → Flügelstürmer |
| side | L / C / R in Spielrichtung (Mitte bis \|z\| < 0,15) |

Ergebnis je System (Mannschaft 0):

| Format | System | Rollen |
|---|---|---|
| 11 | 4-4-2 | TW, AV ×2, IV ×2, FL ×2, 8 ×2, MS ×2 |
| 11 | 4-3-3 | TW, AV ×2, IV ×2, 6, 8 ×2, FS ×2, MS |
| 11 | 4-2-3-1 | TW, AV ×2, IV ×2, 6 ×2, FL ×2, 10, MS |
| 11 | 3-5-2 | TW, IV ×3, FL ×2, 6, 8 ×2, MS ×2 |
| 9 | 3-3-2 / 3-4-1 / 4-3-1 / 2-4-2 | IV ×3, FL ×2, 8, MS ×2 / IV ×3, FL ×2, 8 ×2, MS / AV ×2, IV ×2, FL ×2, 8, MS / IV ×2, FL ×2, 8 ×2, MS ×2 |
| 7 | 2-3-1 / 3-2-1 / 2-2-2 / 3-1-2 | IV ×2, FL ×2, 8, MS / IV ×3, 8 ×2, MS / IV ×2, 8 ×2, MS ×2 / IV ×3, 8, MS ×2 |
| 5 | 2-1-1 / Raute / 2-2 / 1-1-2 | IV ×2, 8, MS / IV, 8 ×2, MS / IV ×2, MS ×2 / IV, 8, MS ×2 |
| 4 | 1-1-1 / 2-1 / 1-2 | IV, 8, MS / IV ×2, MS / IV, MS ×2 |

## D. Änderungen
Neu `src/sim/roles.js`. Sonst nichts – das Spiel nutzt die Rollen erst ab Schritt 5.

## E. Tests
Neu `tests/roles.test.js` (3 Tests): Großfeld-Systeme genau, jedes System jedes Formats vollständig mit genau einem Torwart,
Seiten gespiegelt.

## F. Messung
- Prüfsumme 8 Plätze × 2 Seeds gegen Commit `02dff2b`: gleich (bitgleich).
- Golden unverändert (kein Spielcode berührt); `tests/roles.test.js` grün. Volle vitest-Suite nicht neu gerechnet (nur neues Modul
  und neuer Test, keine bestehende Datei geändert).
- Rechenzeit nach Schritt 3 (Einzelprozess, 3 Spiele, Seeds 500–502): Großfeld 2 341 ms je Spiel (Audit vorher 2 862 ms),
  Sportplatz 1 689 (1 703), Rasenplatz 1 150 (845), Hinterhof 589 (728) – Schwankungen im Container in beide Richtungen,
  kein Hinweis auf Mehrkosten durch die Aufteilung.

## G. Ergebnis
Rollen stehen für Absicht und Aufgaben (Schritt 5) bereit; Spiel unverändert.

## H. Risiken
Die Tiefengrenze 0,08 hängt an den gestauchten Formationen (`tactics.js tight`); ein neues System braucht ggf. einen Blick auf
die Rollen (Test meldet unbekannte Rollen, nicht falsche).
