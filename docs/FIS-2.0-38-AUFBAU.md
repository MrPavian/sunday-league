# FIS 2.0 – Abwehr: Spielaufbau absichern (`BUILD_SAFE`)

Stand 2026-12-08. ROADMAP „Verhalten der Spielerrollen“ Punkt 4 (Abwehr), Nutzerentscheid „Spielaufbau absichern“ zu
`docs/FIS-2.0-37-ABWEHR.md`.

## A. Diagnose (Großfeld, neues Messwerkzeug `builddiag`, 60 Spiele)
Ballverluste im eigenen Abwehrdrittel, solange höchstens die Hälfte der eigenen Feldspieler hinter dem Ball steht: 10,9 je Spiel, daraus
1,0 Tore (≤ 15 s). Größte Posten mit bekannter letzter Aktion:

| letzte eigene Aktion | je Spiel | Tore daraus |
|---|---|---|
| Verteidiger, flacher Pass (12,9 m) | 1,42 | 0,15 |
| Torwart, kurzer Abstoß (12,7 m) | 0,73 | 0,12 |
| Ballführender dribbelt (ohne Pass) | 1,72 | 0,20 |
| Abpraller nach Schuss | 1,32 | 0,22 |

Der Torwart spielt kurz, sobald um den Mitspieler 4 m frei sind (`src/sim/ai/keeper.js` openMate).

## B. Schicht `BUILD_SAFE` (`src/sim/buildsafe.js`, Standard **aus**, Spielwerte)
- `gk`: kurz nur, wenn um den Mitspieler `gkNear` = 8 m frei sind; sonst weit.
- `pass`: Verteidiger im eigenen Drittel (KI) klärt, statt auf einen Mitspieler zu spielen, an dem ein Gegner näher als 4 m steht.

Neu `tests/buildsafe.test.js` (2 Tests). Schalter aus: bitgleich.

## C. Messung
`builddiag` Großfeld, 60 Spiele:

| | Verluste im Aufbau | Tore daraus | Tore gesamt |
|---|---|---|---|
| aus | 10,93 | 1,02 | 2,42 |
| `gk` | 8,90 (kurzer Abstoß abgefangen: fällt weg) | 0,87 | 2,37 |
| `pass` | 11,70 | 1,00 | 2,60 |
| beide | 9,18 | 0,88 | 2,42 |

`qa-fis` (550 Spiele je Format) für `gk`; Basis: Stand mit `DEEP_PASS` auf dem Großfeld (kleinere Formate gegen die Basis ohne):

| Format | Tore „ausgewogen“ | Tore „effekt“ | Ballgewinne hoch (Pressing kurz) |
|---|---|---|---|
| 5er | 1,87 → 1,77 | 2,48 → 2,42 | 2,97 → 3,03 |
| 7er | 1,43 → 1,67 | 2,00 → 1,70 | 3,80 → 2,93 |
| 9er | 1,33 → 1,03 | 2,98 → 2,73 | 5,73 → 4,20 |
| Großfeld | 1,50 → 1,37 | 3,70 → 3,00 | 3,80 → 3,53 |

## D. Ergebnis
- `gk` wirkt wie gewollt: Keine billigen Ballverluste mehr nach kurzem Abstoß. Weniger hohe Ballgewinne für den Gegner – vor allem der
  Stil „effekt“ verliert dadurch Tore (Großfeld 3,70 → 3,00, 9er 2,98 → 2,73); im Stil „ausgewogen“ im Rauschen.
- `pass` ohne Wirkung (der Verteidiger klärt, der Ball kommt zurück).
- **`gk` eingeschaltet 2026-12-08** (Nutzerentscheid), `pass` bleibt aus. Golden-Fingerabdrücke und `qa-regress`-Basis neu geschrieben.
  Teständerungen mit Zustimmung: `tests/lines.test.js` 24 statt 12 Seeds (Verhältnis je 12er-Gruppe 0,86–1,00, auch ohne Änderung;
  901–912 mit `gk` 0,951 bei Grenze 0,95), Zeitlimit 900 → 1800 s; `tests/habits.test.js` „nach innen“ 120 statt 60 Spiele (0,71 in
  3001–3060, 0,92 in 3061–3120; zusammen 0,80, ohne Gewohnheit 0,46), Zeitlimit 240 → 480 s; `tests/buildsafe.test.js` prüft den
  neuen Standard.

## E. Risiken
Mit Schalter aus keine.
