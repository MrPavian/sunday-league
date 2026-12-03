# FIS 2.0 – Schritt 3: `ai.js` aufteilen, gemeinsame Sicht (bitgleich)

Stand 2026-12-03. Nutzerauftrag „Ja“ zu Schritt 3. Konzept: `docs/FIS-2.0-01-ARCHITEKTUR.md` Abschnitt 2.1, 3 und 10.

## A. Problem
`sim/ai.js` (1 641 Zeilen) mischte Mannschafts-KI, Laufwege, Entscheidung am Ball, Standards und Torwart; Tempo- und
„Gegner nah?“-Formeln waren an mehreren Stellen nachgebaut (Audit Abschnitt 7).

## B. Ist-Zustand
Eine Datei, 44 Exporte, Kreisimport mit `actions.js`.

## C. Lösung
Code **unverändert** verschoben; `ai.js` bleibt die öffentliche Schnittstelle mit denselben 44 Exporten (Skripte, Tests und
`actions.js` importieren weiter von dort; Schalter wie `OFFSIDE_SENSE.on` bleiben dieselben Objekte).

| Datei | Inhalt | Zeilen |
|---|---|---|
| `sim/ai/common.js` | Schwierigkeitsgrad (`aiSkill`, `keeperReaction`), Flügel-/Strafraumgrenzen, `OFFSIDE_MARGIN`, `keeperZone` | 36 |
| `sim/ai/team.js` | `updateTactics`, `LINES`/`holdLine`, Lenken, Zurufe | 398 |
| `sim/ai/support.js` | `anchor`, `supportSpot`, `laneScore`, Ball erreichen (`reachSpot`, `receiveSpot`), `BOX_ATTACK` | 358 |
| `sim/ai/decide.js` | `outfieldIntent`, `aiDecide`, Dribbeln, Flanke, Steilpass (`throughTarget`, `OFFSIDE_SENSE`), Zweikampf | 584 |
| `sim/ai/setplays.js` | Einwurf, weiter Einwurf, Ecke, Freistoß | 134 |
| `sim/ai/keeper.js` | `keeperIntent`, `openMate`, Flankenabfangen | 176 |
| `sim/ai.js` | Fassade (Re-Exporte) | 10 |

18 bisher interne Funktionen/Werte werden zwischen den neuen Dateien gebraucht und sind dort exportiert (nicht über die Fassade).

Neu `sim/context.js` (gemeinsame Sicht, erster Teil): `baseSpeed`, `topSpeed`, `opponentNear` – ersetzt 6 nachgebaute
Tempoformeln (`actions.js` Bewegung, `ai/support.js`, `ai/decide.js` Laufduell) und 5 „Gegner näher als r?“-Prüfungen
(1,8 / 2 / 2,2 / 2,5 m, Torwartzone) **mit ihren bisherigen Werten**.

Nicht gemacht, mit Grund:
- **Trainer-Charaktere zusammenlegen (E4):** keine echte Doppelung – `intel/philosophy.js` liest `PERSONAS` aus `sim/aicoach.js`
  und ergänzt nur. Das Audit (Abschnitt 7 Punkt 6) hatte das überzeichnet.
- **Flugbahn einmal je Schritt:** Der Ball kann sich innerhalb eines Schritts zwischen zwei Aufrufen ändern (Pass, Kopfball);
  ein Zwischenspeicher wäre nicht sicher bitgleich. Folgt, wenn `space.js` die Bahn braucht.
- **Passweg- und Druckwerte vereinheitlichen:** ändert das Spiel – eigener, gemessener Schritt (Schalter `CONTEXT_UNIFY`).

## D. Änderungen
`src/sim/ai.js` (Fassade), `src/sim/ai/*.js` (neu), `src/sim/context.js` (neu), `src/sim/actions.js` (4 Stellen über `context.js`).

## E. Tests
Keine Tests geändert.

## F. Messung
- Nicht-leere Codezeilen vorher/nachher: 1 575 = 1 575, gleicher Inhalt (abgesehen vom eingefügten `export`).
- Exporte der Fassade gleich (44).
- Prüfsumme der Ereignisfolge, Spielstand und Endpositionen: 8 Plätze × 2 Seeds, alter Stand (Commit `02dff2b`) gegen neu – **gleich**,
  nach der Aufteilung und nach `context.js`.
- Golden-Test grün; vitest voll grün (1 698 / 1 698) nach der Aufteilung und nach `context.js`.
- `qa-regress` und `qa-fis` nicht neu gerechnet: Bei gleicher Ereignisfolge auf allen Plätzen ergeben sie dieselben Zahlen; die
  Rechenzeit misst Schritt 4 mit.

## G. Ergebnis
Struktur für Schritt 4 ff. steht (Rollen, Absicht, Wahrnehmung kommen als eigene Module dazu); Spiel unverändert.

## H. Risiken
Kreisimporte (`actions.js` ↔ `ai.js` ↔ `ai/*`) bestehen wie vorher; keine Datei nutzt beim Laden Werte aus einer anderen
(geprüft: alle Spiele laufen, Exporte vollständig).
