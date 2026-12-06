# FIS 2.0 – Phase 5 Abschlussaudit

Stand 2026-12-06. Nutzerauftrag „Mach es so“ zum Vorschlag: Phase 5 Abschlussaudit (volle Tests, Build, E2E, Golden,
Langzeitsimulation, Performancevergleich). Stand des Codes: Commit ac76898 (`RUN_TIMING` und `LINE_TRAP` an, `depth`-Chance 0,35).
Es wurde kein Spielcode geändert; behoben wurde ein Fehler in der Oberfläche (Abschnitt E).

## A. Ergebnisse

| Prüfung | Werkzeug | Ergebnis |
|---|---|---|
| Unit- und Golden-Tests | `npx vitest run` | 274 Dateien, 1756/1756 bestanden (Golden-Prüfsummen eingeschlossen) |
| Build | `npm run build` | bestanden (nur der bekannte Hinweis auf Blöcke > 500 kB) |
| Browser-Tests | `npm run e2e` (Port 4299) | alle bestanden (ui, match, memory, modes; modes nach Behebung E erneut, 28 Prüfungen) |
| Determinismus | `scripts/determinism.mjs` zweimal, Vergleich | gleich (Karriere Seeds 11 und 4242, 8 Spiele, Spielstand) |
| Langzeitsimulation | `scripts/longrun.mjs 8 4242` | 8 Saisons, 0 Fehler, 0 doppelte Texte je Woche, 816 verschiedene von 1545 Texten |
| Regression Großfeld | `scripts/qa-regress.mjs` | 0 Warnungen, 0 Hinweise (Basis vom 2026-12-06) |

## B. Spielbild (`scripts/match-audit.mjs`, 60 Spiele, stark gegen stark)

| | Großfeld | Rasenplatz (7er) |
|---|---|---|
| Tore je Spiel | 2,78 | 3,30 |
| Schüsse je Spiel (aufs Tor) | 24,0 (54 %) | 25,2 (40 %) |
| Pässe je Spiel | 165,5 | 112,4 |
| Abseits je Spiel | 4,2 | 0 (kein Abseits) |
| Fouls / Karten je Spiel | 7,9 / 2,0 | 4,8 / 1,3 |
| Ecken je Spiel, Tor nach Ecke | 5,1, 10 % der Ecken | 3,1, 8 % der Ecken |
| Kopfballtore | 5 % der Tore | 3 % |
| Unentschieden | 30 % | 35 % |

Abseits auf dem Großfeld liegt mit 4,2 im Zielband 4–5 (I23). In `qa-regress` (anderes Setup, ausgewogen) sind es 2,49 Tore je Spiel.

## C. Rechenzeit

| Messung | vorher | jetzt |
|---|---|---|
| `qa-regress` Großfeld, µs je Schritt | Basis 64,1 | 61,6 |
| `qa-fis` (550 Spiele je Format), ms je Spiel 5er / 7er / 9er / Großfeld | gespeicherte Basis 1419 / 1911 / 2813 / 3738 | 1255 / 1718 / 2760 / 3745 |

Die neuen Schichten kosten keine messbare Rechenzeit; Schwankungen der Maschine liegen bei etwa ± 10 %.

## E. Gefundener Fehler (behoben)
E2E „modes“: „Spielstände öffnen und schließen“ brach mit `kbd is not defined` ab. `src/ui/SaveSlots.js` nutzte den
Tastaturhinweis `kbd` seit dem UI-Review vom 2026-12-01 (d60d6bf), ohne ihn aus `src/ui/ds.js` zu importieren – die Spielstände
stürzten beim Öffnen ab. Import ergänzt; andere Dateien ohne diesen Fehler. Danach Build, E2E „modes“ und vitest 1756/1756 grün.

## D. Offene Punkte
- Druckanteil: 52–57 % der Pässe unter aktivem Druck (Gegner < 5 m läuft an), Serie A etwa 10,5 % (StatsBomb, arXiv 2506.22119).
  Siehe `docs/FIS-2.0-19-INTEGRATION.md` Abschnitt F.
- Tore Großfeld etwas niedrig (`qa-regress` 2,49, match-audit 2,78).
- Kopfballtore Großfeld 5 % (Ziel 10–15 %, I7/I14).
- Phase 3 Punkte 7–10 (Einzelaktionen, Fehler, Torwart, Animationen).
- Kein Test auf einem echten Android-Gerät; der Gerätetest folgt durch den Nutzer.
