# FIS 2.0 – Folgeauftrag 1: Architektur Team AI und Player AI (Fortschreibung)

Stand 2026-12-08. Folgeauftrag 1 (`docs/FIS-2.0-FOLGEAUFTRAEGE.md`), Nutzerfreigabe „weiter mit Folgeauftrag 1“. **Keine Implementierung.**
Fortschreibung von `docs/FIS-2.0-01-ARCHITEKTUR.md` (Phase 1, geplanter Zustand) auf Basis des Ist-Audits (`docs/FIS-2.0-00-AUDIT.md`)
und des Kompendium-Abgleichs (`docs/FIS-2.0-42-KOMPENDIUM-ABGLEICH.md`). Dateiverweise auf Commit `8eeda03`.

## A. Problem
Der Auftrag verlangt Schnittstellen zwischen Team Intent, Player Intent, Perception Model, Tactical Coordination und Action Evaluation,
dazu Datenfluss, Zuständigkeiten, Update-Zyklen, Abhängigkeiten und Testkonzept – unter Einbezug des Vorhandenen. Seit Phase 1 sind viele
Schritte gebaut (Berichte 02–42); das Konzept von damals beschreibt nicht mehr, was es gibt. Diese Fortschreibung beschreibt **den gebauten Stand** als
Architektur und legt fest, **wo** die offenen Punkte aus dem Kompendium-Abgleich eingebaut werden – ohne zweites System.

## B. Ist-Zustand: geplant (Phase 1) gegen gebaut

| Baustein (Phase 1) | Geplant | Gebaut (Stand heute) |
|---|---|---|
| `src/sim/ai.js` → `src/sim/ai/*` | Fassade, Inhalt bitgleich verteilt | **gebaut** (`ai/team.js`, `decide.js`, `support.js`, `keeper.js`, `setplays.js`, `common.js`) |
| `src/sim/context.js` | eine Sicht je Schritt (`ctx(m)`: Gegnerlisten, ein Tempomodell, eine Druckfunktion, ein Passwegmodell, Flugbahn) | **teilweise**: nur gemeinsame Formeln `baseSpeed`, `topSpeed`, `opponentNear` (bitgleich, alte Radien je Aufrufstelle). Kein `ctx(m)`-Zwischenspeicher, keine Vereinheitlichung (`CONTEXT_UNIFY` nicht gebaut) |
| `src/sim/roles.js` | Feinrollen | **gebaut** (`teamRoles`, `fineRole`; `roleplay.js` `roleOf` mit Zwischenspeicher alle 2 s) |
| `src/sim/intent.js` | Phase, Absicht (`shape`, `press`, `tasks`), 4 Hz | **teilweise**: Phase je Schritt (`phaseOf`, `updateIntent`), Aufgaben **nur gegen den Ball** (Gegenpressing, Passweg, Pressingauslöser in `applyIntentDefence`). `shape` (dynamische Formen je Feinrolle) und Angriffsaufgaben **nicht gebaut**. Schalter `INTENT` aus |
| `src/sim/coord.js` | Aufgaben → Spieler, Raum-Register `claims` | **teilweise**: Aufgaben mit Mindestdauer (`assign`, `release`, `holders`). Raum-Register **nicht gebaut** |
| `src/sim/perception.js` | Wahrnehmung bei Entscheidungen, eigener Zufall | **gebaut** (`perceive`, `perceiveAll`, `recordPositions`, Teilschalter `decide`, `rush`), Schalter aus |
| `src/sim/options.js` | Optionsliste mit Wert, weiche Wahl | **teilweise**: nur Passzielwahl (`choosePassTarget`). Schuss, Flanke, Dribbling, Steilpass bleiben in der Kaskade `ai/decide.js` `aiDecide` |
| `src/sim/space.js` | Raumkontrolle auf Kandidatenpunkten | **gebaut** (`arrival`, `fastest`, `control`), Schalter aus |
| Messrahmen `scripts/qa-fis.mjs` | Tests A–I | **gebaut** |

Nicht geplant, aber entstanden: **Verhaltensschichten** als eigene kleine Module mit Schalter (`possess.js`, `roleplay.js`,
`deeppass.js`, `buildsafe.js`, `block.js`, `attack.js`, `wing.js`, `transition.js`, `runs.js`, `midrun.js`, `crosswait.js`,
`headshot.js`, `linedrop.js`, `habits.js`, `mind.js` …). Sie hängen sich an genau einer Stelle in `ai/*` oder `actions.js` ein. Dieses
Muster hat sich bewährt (bitgleich prüfbar, einzeln messbar) und wird Teil der Architektur (Abschnitt G).

## C. Architektur: Zuständigkeiten

```
plan.js (Stil, Befehle, Umsetzung)   aicoach.js / switches.js (KI-Trainer, Umstellungen)          strategisch, selten
        │
        ▼
intent.js  TEAM INTENT: Phase, Absicht (Form, Pressing, Aufgaben)                                  je Schritt + Ereignis
        │
        ▼
coord.js   TACTICAL COORDINATION: Aufgabe → Spieler (Mindestdauer), Raum-Register                    je Schritt
        │
        ▼
ai/team.js updateTactics: genau ein Jäger, Absicherer, Adressat, Kette (LINES, LINE_TRAP),            je Schritt (60 Hz)
           Kopfballduell, Aufgaben aus intent/coord → m.tactics[p.id]  (= PLAYER INTENT ohne Ball)
        │
        ▼
ai/decide.js outfieldIntent / ai/keeper.js keeperIntent: PLAYER INTENT je Spieler                     je Schritt
   ├─ ohne Ball: Auftrag m.tactics[p.id] → Laufziel (ai/support.js anchor/supportSpot, runs.js)       Neuwahl bei Bedarf
   └─ am Ball:  perception.js PERCEPTION (was sieht er) → ACTION EVALUATION                          bei Entscheidung
                (aiDecide-Kaskade + options.js; Ergebnis p.pending)                                   (decideTimer)
        │
        ▼
actions.js MOVEMENT EXECUTION: movePlayer (Trägheit, Kraft), tryExecute → pass/shoot/… (Streuung)    je Schritt (60 Hz)
        │
        ▼
ball.js, tackles.js, offside.js, match.js (Ereignisse m.events) ──► analytics.js, matchlog.js (nur lesend)
```

| Komponente | Aufgabe | Module | Darf nicht |
|---|---|---|---|
| Match Context | gemeinsame Formeln und Sichten aus `m` | `context.js`, `profiles.js` `pressureOn` | eigenen Zustand halten |
| Team Intent | Phase, Absicht, Aufgaben der Mannschaft | `intent.js`, liest `plan.js` | Laufwege vorgeben |
| Tactical Coordination | wer welche länger dauernde Aufgabe hat; belegte Räume | `coord.js`, `ai/team.js` | Aufgaben je Schritt wechseln lassen (Hysterese) |
| Player Intent | Auftrag annehmen, abweichen, eigenes Laufziel | `ai/decide.js`, `ai/support.js`, `ai/keeper.js`, Schichten | mehr wissen als die Wahrnehmung |
| Perception | was der Spieler weiß | `perception.js`, `mind.js` | `m.rng` benutzen (eigener Zufall, E1) |
| Action Evaluation | Optionen bewerten, wählen | `ai/decide.js` `aiDecide`, `options.js`, `combos.js` | ausführen |
| Movement Execution | Bewegung und Ausführung mit Streuung | `actions.js`, `tackles.js`, `ball.js` | entscheiden |

## D. Schnittstellen (Datenstrukturen am Spielobjekt, nie gespeichert)

| Schnittstelle | Heute | Ergänzung (für Folgeaufträge 2–5) |
|---|---|---|
| **Team Intent** `m.intent[team]` | `{ phase: 'BESITZ'\|'GEWINN'\|'VERLUST'\|'GEGNER', since }` (`intent.js` `updateIntent`, nur bei `INTENT.on`) | `shape: { line, width, compact, offsets: { [Feinrolle]: {dx, dz} } }` je Phase und System (Tabelle, nicht im Code verteilt); `press: { zone, intensity }`; `tasks: [{ kind, zone\|target, prio }]` auch im Ballbesitz (UNTERSTUETZEN, BREITE, HINTERLAUFEN, HALBRAUM, STRAFRAUM, ABSICHERN, RESTVERTEIDIGUNG) |
| **Ereignisse an Team Intent** | Ballverlust/-gewinn über `m.lostAt`; Pass über `m.pass`; Rückpass `m.backPass` | Neubewertung bei „überspielte Pressinglinie“ (aus `analytics.js` `lines`), „Durchbruch“ (Gegner mit Ball hinter der Kette), Wechsel/Systemwechsel (`roleOf` neu) |
| **Coordination** `m.tasks[team][kind]` | `{ id, since, until }` über `assign(m, team, kind, pick, { hold, valid })` | `m.claims[team]`: belegte Laufziele `{ id, x, z, until }`; `supportSpot` und Läufe bestrafen belegte Punkte (heute nur „Mitspieler < 3 m“) |
| **Player Intent ohne Ball** `m.tactics[p.id]` | `{ type: chaser\|cover\|mark\|zone\|support\|run\|receive, x, z, trap?, cp? }` je Schritt aus `updateTactics`; Laufziel `p.supportSpot` (`{ x, z, box? }`) | Feld `task` (Verweis auf die Aufgabe aus `coord`), damit Abweichungen messbar werden; Ereignis `deviate` (geplant in Phase 1, nicht gebaut) |
| **Player Intent am Ball** `p.pending` | `{ type: pass\|shoot, targetId?, through?, lofted?, ttl, cone, … }` aus `aiDecide`; Bedenkzeit `p.decideTimer` | unverändert; zusätzlich `p.lastChoice = { options, chosen, value }` nur bei Messläufen (Entscheidungsqualität, Kompendium 15.4) |
| **Perception** | `perceive(m, p)` → `{ mates, opps }` mit Zeitstempel und Gedächtnis; `perceiveAll(m, p)` (Liste für Entscheidungen); `perceptionFor(m, p, a, zone)` für die Passwahl | „erwartete Entwicklung“ als eigener Teil (Kompendium 1.3): `expect: [{ kind: 'run'\|'pass'\|'loose', who, pos, conf }]` aus Körperstellung, Laufrichtung, Ballflug – nie garantiert |
| **Action Evaluation** | Kaskade `aiDecide` (Schuss, Flanke, Ablage, Doppelpass, Steilpass, Pass, Dribbling) + `choosePassTarget(m, p, a, { cone, view })` | schrittweise in `options.js` überführen (je Option ein Wert = Erfolgschance × Ertrag), jede Überführung bitgleich-prüfbar und einzeln gemessen; Dritter Mann und Steil-Klatsch-Tief in `combos.js` |
| **Movement Execution** | `movePlayer(m, p, intent, dt)`, `tryExecute(m, p)`, `pass`, `shoot` (Streuung aus Technik, Druck, Kraft, Boden) | unverändert; Kraft auch für Richtungswechsel und Zweikämpfe (Kompendium 12.1) |

## E. Datenfluss je Schritt (heute, `src/sim/match.js` `step`)

1. `stepAnalytics` (liest nur).
2. Ball und Sonderzustände (`stateMove` für Liegende), Standards.
3. `updateTactics(m, dt)` (`ai/team.js`): Besitz und Phase (`updateIntent`), Positionsgedächtnis (`recordPositions`), Kombination
   prüfen (`considerCombo`), letzte Linie `m.defLine`, Rückpass, je Team: Jäger, Absicherer, Presser, Aufgaben (`applyIntentDefence`),
   Kette (`holdLine`, `lineTrap`), Unterstützung (`supportSpot`), Kopfballduell → `m.tactics`.
4. Je Spieler: `humanIntent` (gesteuerter Spieler) / `keeperIntent` / `outfieldIntent` → Bewegungswunsch; `movePlayer`.
5. `resolveTackles`; je Spieler `tryExecute` (geplante Aktion ausführen); `headerTouch`.
6. `stepBall` (Physik, Tor, Aus, Pfosten) → Ereignisse in `m.events`.

## F. Update-Zyklen

| Ebene | Takt heute | Ziel |
|---|---|---|
| strategisch (Stil, System, KI-Trainer) | Befehle/Umstellungen bei Ereignis bzw. Minute (`switches.js`, `aicoach.js`) | unverändert |
| Team Intent (Phase) | je Schritt (60 Hz), billig | Phase je Schritt; `shape` und Aufgaben im Ballbesitz 4 Hz + Ereignis |
| Coordination | je Schritt, Aufgaben halten `hold` s | unverändert; Raum-Register mit Ablaufzeit |
| Player Intent ohne Ball | je Schritt; Laufziel-Neuwahl bei Bedarf (`SUPPORT_FREE.recheck` 0,3 s) | unverändert |
| Wahrnehmung | Positionsgedächtnis alle 0,1 s (`PERCEPTION.every`), Schulterblick 0,4–1,2 s | unverändert |
| Action Evaluation | bei Entscheidung (`decideTimer`, 0,1–0,8 s) | unverändert |
| Ausführung, Bewegung, Ball | 60 Hz | unverändert |

## G. Abhängigkeiten und Bauregeln

- `src/sim` importiert nie `src/render` oder three.js (geprüft); die Darstellung liest nur.
- Zyklische Importe innerhalb `ai/*` (`decide.js` ↔ `support.js`) sind erlaubt, solange nur Funktionen (nicht Werte beim Laden) genutzt
  werden.
- **Schicht-Muster (verbindlich):** Jede Verhaltensänderung ist eine Schicht mit Schalter `{ on, … }`, Standard aus; Einhängen an genau
  einer Stelle; mit Schalter aus Prüfsumme 8 Plätze × 2 Seeds bitgleich; eigener Test (Schalter aus + Wirkung); einzeln gemessen
  (`qa-fis`, Diagnose); Bericht A–H; Einschalten nur auf Nutzerentscheid, dann Golden und Regress-Basis mit Freigabe. Schichten ohne
  Wirkung bleiben im Code (E5).
- Zufall: `m.rng` für Spielentscheidungen; Wahrnehmung eigener Zufall (E1). Keine anderen Zufallsquellen.
- Neue Werte sind Spielwerte, hergeleitet, Modell oder belegt – und so gekennzeichnet.

## H. Einbauorte für die offenen Punkte (Kompendium-Abgleich) und die Folgeaufträge

| Folgeauftrag | Offener Punkt | Wo (vorhandenes Modul erweitern) |
|---|---|---|
| 2 Team Intelligence | dynamische Formen je Phase (z. B. Aufbau 3-2-5), Angriffsaufgaben, Neubewertung nach überspielter Linie | `intent.js` (`shape`, `tasks` im Ballbesitz) → `ai/support.js` `anchor` liest den Versatz je Feinrolle; Ereignis aus `analytics.js` |
| 3 Player Intelligence | Wahrnehmung wirksam machen (Grundsatz 1), Spielintelligenz über die Wahrnehmung, erwartete Entwicklung, Spielertypen Techniker/Pressingspezialist/Abräumer/Kreativer/Unerfahrener (aus vorhandenen Werten), „abgezockt führen“, mentale Ermüdung | `perception.js`, `mind.js`, `profiles.js` (Ableitung, keine neuen Attribute), `mentality.js`, `plan.js` `adherence` je Spieler |
| 4 Raum, Laufwege, Kombinationen | Dritter Mann, Steil-Klatsch-Tief, Diagonal-/Unter-/Gegen-/Bindungslauf, Raum-Register, Raummodell im Freilaufen | `combos.js`, `ai/support.js`, `runs.js`, `coord.js` (`claims`), `space.js` |
| 5 Pressing und Defensive | Dauerdruck (Grunddruck nach Stil und Zone), Passweg, Auslöser, vorausschauende Kette – **nur mit einer Lösung für die Torzahl** | `block.js`/`PRESS_BASE`, `intent.js` (lane, trigger), `ai/team.js` (`LINES`, `LINE_TRAP.antic`) |
| 6 Individuelle Aktionen | Entscheidung/Ausführung bei Schuss und Flanke trennen; Fehler aus Entscheidung | `ai/decide.js` → `options.js`; `actions.js` |
| 7 Darstellung | nur Zustände aus der Simulation | `src/render/*` liest `m` |
| 8 Validierung | alles gegen die Ausgangsversion | `qa-fis` (+ neue Kennzahlen), Diagnosewerkzeuge (Abschnitt I) |

## I. Testkonzept

| Ebene | Werkzeug | Zweck |
|---|---|---|
| Einheit | je Schicht ein Test in `tests/` (Schalter-Standard, Wirkung in einer gebauten Szene) | Verhalten ist da und abschaltbar |
| Bitgleichheit | Prüfsumme 8 Plätze × 2 Seeds (heute ein Werkzeug außerhalb des Repos), Golden-Fingerabdrücke `tests/golden.test.js` | Schalter aus ändert nichts |
| Regression | `scripts/qa-regress.mjs` (Basis mit Freigabe) | breite Kennzahlen je Format |
| FIS-Messrahmen | `scripts/qa-fis.mjs` A–I (550 Spiele je Format; A Klasse, B Taktik, C Disziplin, D Pressing, E Stärke, F Umschalten, G Formate, H Determinismus, I Rechenzeit) | Wirkung und Rechenbudget (+20 % je Schicht, +50 % gesamt) |
| Diagnose | Werkzeuge dieses Strangs: Ballbesitz (`posdiag`, `possdiag`), Rollen (`roldiag`), Steilpass (`throughdiag`), Ballverlust (`lossdiag`), Aufbau (`builddiag`), Kette (`kettediag`, `linediag`), Torwart (`keepdiag`), Kopfball (`hdrdiag`), Flügel (`widediag2`), Druck (`recvdiag`), Umschalten (`transdiag`) | Ursachen finden, bevor gebaut wird |
| Echte Vergleichswerte | je Tor / je Schuss / je 10 Minuten (`docs/FIS-2.0-33-MASSSTAB.md`), Quelle oder Kennzeichnung | keine erfundenen Zielwerte |
| Neu (für 3, 4, 8) | Entscheidungsqualität getrennt von der Ausführung (`p.lastChoice` in Messläufen: bester Wert der Optionen gegen gewählten); Dritter-Mann-Aktionen; Szenario G Ermüdung | Kompendium 15.4, 18 G |

**Lücke im Testkonzept:** Die Prüfsumme und die Diagnosewerkzeuge liegen heute nur in der Arbeitsumgebung, nicht im Repository. Damit
Messungen wiederholbar sind (Folgeauftrag 8), gehören sie nach `scripts/` (z. B. `scripts/fis-hash.mjs`, `scripts/fis-diag/*.mjs`) –
ohne Spielcode zu ändern.

## J. Entscheidungen für den Nutzer

| Nr. | Frage | Vorschlag |
|---|---|---|
| A1 | Prüfsumme und Diagnosewerkzeuge ins Repository (`scripts/`)? | Ja – nur Messcode, Spiel unverändert |
| A2 | `context.js` vereinheitlichen (ein Druckmaß, ein Tempomodell; `CONTEXT_UNIFY`, gemessen)? | Später, mit Folgeauftrag 5 (Druck ist dort das Thema) |
| A3 | Raum-Register in `coord.js`? | Ja, mit Folgeauftrag 4 |
| A4 | Reihenfolge der Folgeaufträge | 3 (Wahrnehmung, Grundsatz 1) → 2 → 4 → 5 → 6 → 7 → 8, wie im Kompendium-Abgleich vorgeschlagen |

## K. Risiken
Keine – reines Konzept, kein Spielcode geändert.
