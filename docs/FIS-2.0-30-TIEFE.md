# FIS 2.0 – Pass in die Tiefe bis in den Strafraum (`DEEP_PASS`)

Stand 2026-12-07. Nutzerentscheid „Weg hinter die Kette“ zu `docs/FIS-2.0-29-GROSSFELDTORE.md`.

## A. Diagnose Steilpässe (Großfeld, 40 Spiele, „ausgewogen“ gegen „ausgewogen“, neues Messwerkzeug `throughdiag`)

| Steilpässe | heute |
|---|---|
| je Spiel | 22,1 (40 % gelupft; 66 % aus dem Mittelfeld) |
| Abstand zum Tor: Passgeber / letzte Linie | 51,2 m / 30,4 m |
| angekommen / abgefangen (Feld, TW) / Abseits / Aus | 53,3 / 21,3 + 1,8 / 15,0 / 2,4 % |
| Annahme: Abstand zum Tor / im Strafraum | 34,7 m / 3,4 % |
| danach ≤ 6 s: Strafraum mit Ball / Schuss (davon im Strafraum) / Tor | 5,1 % / 42,3 % (10,1 %) / 4,7 % |

Der Zielpunkt liegt fest 3 m hinter der letzten Linie (`src/sim/ai/decide.js` `throughTarget`). Die Linie steht dabei im Mittel 30 m vor
dem Tor; der Ball wird also 27–35 m vor dem Tor angenommen, und es folgt meist ein Fernschuss.

## B. Schicht `DEEP_PASS` (`src/sim/deeppass.js`, Standard **aus**, alle Werte Spielwerte)
Wen und ob der Passgeber anspielt, bleibt wie bisher (Punkt 3 m hinter der Linie). Gespielt wird aber auf den tiefsten Punkt
(`depths` 6, 10, 14 m hinter der Linie, höchstens bis vor den Torraum), bei dem der Läufer das Laufduell nach derselben Rechnung noch
gewinnt (`need` 0 s Vorsprung). Ein erster Versuch, der auch die Auswahl auf den tieferen Punkt umstellte, spielte weniger Steilpässe
(22 → 16) und wurde verworfen.

Neu `tests/deeppass.test.js` (2 Tests): Schalter aus; gleicher Empfänger und gleicher Vorsprung, Zielpunkt nie flacher, oft tiefer.
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## C. Messung (Großfeld)

| | aus | `DEEP_PASS` |
|---|---|---|
| Steilpässe je Spiel | 22,1 | 19,9 |
| angekommen / TW fängt / Aus | 53,3 / 1,8 / 2,4 % | 44,1 / 6,3 / 11,2 % |
| Annahme im Strafraum | 3,4 % | 12,8 % |
| danach Strafraum mit Ball / Tor | 5,1 / 4,7 % | 15,7 / 6,0 % |
| Schüsse aus dem Strafraum (`goaldiag`, 60 Spiele) | 25,6 % | 30,2 % |
| Tore je Spiel (`goaldiag`, 60 Spiele) | 2,23 | 2,42 |
| Tore je Spiel (`hdrdiag`, 200 Spiele) | 2,15 | 2,52 |
| Ecken / Kopfballtore (`hdrdiag`) | 3,15 / 2,6 % | 2,90 / 2,4 % |
| Flanken (`hdrdiag`) | 7,84 | 7,50 |

Kleinere Formate (`goaldiag`, 60 Spiele, Tore aus → an): 5er 3,05 → 3,32, 7er 2,60 → 2,78, 9er 2,75 → 2,82 (Schwankung etwa ± 0,3).

Breite Messung `qa-fis` (550 Spiele je Format, gegen die neue Basis nach Teil C):

| Format | Tore „ausgewogen“ aus → an | Tore „effekt“ aus → an | Passquote „ausgewogen“ aus → an |
|---|---|---|---|
| 5er | 1,87 → 1,80 | 2,48 → 2,15 | 64,3 → 63,8 % |
| 7er | 1,43 → 1,67 | 2,00 → 2,43 | 67,0 → 64,8 % |
| 9er | 1,33 → 1,23 | 2,98 → 3,02 | 65,2 → 64,1 % |
| Großfeld | **0,80 → 1,50** | 3,63 → 3,70 | 66,9 → 67,4 % |

Standardfehler etwa ± 0,2–0,35; außer dem Großfeld „ausgewogen“ (über 3 Standardfehler) liegt alles im Rauschen.

## D. Ergebnis
`DEEP_PASS` hebt die Großfeld-Tore im geordneten Spiel deutlich, ohne Druck oder Torwart zu ändern; Ecken und Kopfballtore halten.
**Eingeschaltet 2026-12-07** (Nutzerentscheid), nur auf dem Großfeld (`deepOn`): Auf allen Plätzen eingeschaltet brachen vier Tests auf
kleineren Plätzen (u. a. 7er-Ecken 2,98 → 2,67 in 48 Spielen), wo die Schicht keinen Gewinn brachte. Auf dem Großfeld gilt die Messung
oben unverändert. Golden-Fingerabdrücke und `qa-regress`-Basis neu geschrieben; Test „Schalter ist aus“ prüft jetzt den Standard, neuer
Test „nur auf dem Großfeld“.

## E. Risiken
Mit Schalter aus keine.
