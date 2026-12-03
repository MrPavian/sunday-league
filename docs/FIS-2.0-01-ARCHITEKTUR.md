# FIS 2.0 – Phase 1: Architekturkonzept

Stand 2026-12-03. Nutzerfreigabe 2026-12-03 („Ja“ zu Phase 1 und zur Reihenfolge aus `docs/FIS-2.0-00-AUDIT.md` Abschnitt 10).
**Keine Implementierung.** Grundlage ist das Ist-Audit; Dateiverweise beziehen sich auf Commit `4594c35`.
Alle Zahlen in diesem Konzept sind Vorschläge (Spielwerte), außer sie sind als gemessen gekennzeichnet.

---

## 1. Leitlinien

1. **Eine Wahrheit:** Das Spielobjekt `m` bleibt die einzige Quelle. Alles Neue (Phase, Absicht, Rollen, Wahrnehmung, Raumwert) ist
   eine **abgeleitete Sicht**, jederzeit aus `m` neu berechenbar, nie im Spielstand gespeichert.
2. **Erst ordnen, dann ändern:** Umbau von `ai.js` und Zusammenführung der Doppelungen **bitgleich** (Golden, Regress unverändert).
   Verhalten ändert sich erst danach, Schicht für Schicht, jede mit Schalter `{ on, … }` und Messung gegen den alten Stand.
3. **Taktung statt Dauerrechnung:** Physik und Bewegung 60 Hz wie heute; Mannschaftsabsicht 4 Hz; Wahrnehmung und Optionswahl nur
   bei Entscheidungen; Raumbewertung nur auf Kandidatenpunkten. Rechenbudget je Schicht ≤ +20 %, insgesamt ≤ +50 % je Spiel (Nutzer, E2).
4. **Taktik-Eingang bleibt `plan.js`:** Stil, Befehle, Umsetzung (`planMods`, `setOrder`) sind die Quelle für Mensch, KI-Trainer und
   `intel/*`. Die Mannschaftsabsicht liest sie, ersetzt sie nicht.
5. **Kein Allwissen, keine Boni, keine Skripte:** Entscheidungen lesen nur, was der Spieler wahrnimmt; keine Tor- oder Ergebnisboni;
   Aufgaben sind Ziele, keine festen Laufwege.
6. **Alle Formate:** Jede Mechanik muss auf 4er bis 11er laufen; wo ein Format etwas nicht hat (Abseits nur Großfeld), wird das im
   Code und in der Messung ausgewiesen.

## 2. Zielarchitektur (Module)

```
                    plan.js (Stil + Befehle + Umsetzung)      situations.js → aicoach.js (unverändert)
                               │
 m (Wahrheit) ──► context.js ──┼──► intent.js  (Team Intelligence: Phase, Form, Pressing, Aufgaben)   4 Hz
                  (Sicht je    │        │
                   Schritt)    │        ▼
                               │    coord.js   (Tactical Coordination: Aufgaben → Spieler, Raum-Register)  4 Hz + Ereignis
                               │        │
                               ▼        ▼
                         roles.js   ai/team.js (heute updateTactics: Jäger, Absicherer, Linie …)          60 Hz
                               │        │
                               ▼        ▼
                       perception.js ─► ai/decide.js + options.js (Player Intelligence, Action Evaluation)  bei Entscheidung
                               │        │
                               ▼        ▼
                          space.js   ai/support.js (Laufwege, Freilaufen)                                 bei Neuwahl
                                        │
                                        ▼
                              actions.js (Movement Execution, Ausführung: Pass/Schuss/Annahme)            60 Hz
```

### 2.1 Bestehende Module – was sich ändert

| Modul | Änderung |
|---|---|
| `sim/ai.js` | wird **Fassade**: exportiert weiter alles wie heute (Tests, Skripte, `actions.js` bleiben lauffähig). Inhalt wandert bitgleich nach `sim/ai/` |
| `sim/ai/team.js` | heute `updateTactics`, `holdLine`, `noteBackPass`, Lenken (`funnel*`), Zonendeckung, Flankenabwehr. Später: liest Aufgaben aus `coord.js` |
| `sim/ai/support.js` | heute `anchor`, `supportSpot`, `laneScore`, `lurking`, `overlap`, `staysBack`, `boxGap`, `receiveSpot`, `reachSpot` |
| `sim/ai/decide.js` | heute `outfieldIntent`, `aiDecide`, `carryIntent`, `throughTarget`, `crossInto*`, `chooseTackle` |
| `sim/ai/keeper.js` | heute `keeperIntent`, `openMate`, `keeperReaction` |
| `sim/ai/setplays.js` | heute Einwurf, weiter Einwurf, Ecke, Freistoß (`THROWIN`, `LONG_THROW`, `CORNER_RUN`, `FREE_KICK` …) |
| `sim/actions.js` | `pass()` bekommt den Pfad „Ziel ist entschieden“ (nur ausführen); die eigene Zielwahl bleibt für den Menschen und bei Schalter aus |
| `sim/plan.js` | `adherence` auch je Spieler nutzbar (Disziplin, Abschnitt 6.4) – Formel unverändert |
| `sim/mind.js` | Werte bleiben; Wirkung künftig über `perception.js`. Das alte Fehler-Modell (`MIND_FX`) bleibt als Schalter für den Vergleich |
| `sim/combos.js` | Dritter-Mann- und Steil-Klatsch-Tief-Kombination (Phase 3) – keine zweite Kombinationsengine |
| `sim/analytics.js`, `matchlog.js` | neue Kennzahlen (Abschnitt 8), weiter nur lesend |
| `intel/philosophy.js` / `sim/aicoach.js` | doppelte like/avoid-Tabellen zusammenlegen (eine Quelle) |

### 2.2 Neue Module (nur diese)

| Modul | Aufgabe | Warum eigenes Modul |
|---|---|---|
| `sim/context.js` | gemeinsame Sicht je Schritt: Gegnerlisten je Team, **ein** Tempomodell, **eine** Druckfunktion, **ein** Passwegmodell, Flugbahn einmal je Schritt | ersetzt die Doppelungen aus Audit Abschnitt 7 (fünf Tempoformeln, sieben Druckdefinitionen, sechs Passwegprüfungen, drei Flugbahnschleifen) |
| `sim/roles.js` | Feinrollen aus `formationEntry` (Abschnitt 4) | heute nur gk/def/mid/fwd; Rollen werden von Absicht, Aufgaben und Laufwegen gebraucht |
| `sim/intent.js` | Spielphase und Mannschaftsabsicht (Abschnitt 5) | eigener Zustand mit eigener Taktung |
| `sim/coord.js` | Aufgabenvergabe und Raum-Register (Abschnitt 7) | trennt „was soll passieren“ (intent) von „wer macht es“ |
| `sim/perception.js` | was ein Spieler wahrnimmt (Abschnitt 6.1) | Grundlage gegen Allwissen; wird nur bei Entscheidungen gerufen |
| `sim/options.js` | Handlungsoptionen bewerten und wählen (Abschnitt 6.2) | Entscheidung getrennt von Ausführung |
| `sim/space.js` | leichte Raum- und Druckbewertung auf Kandidatenpunkten (Abschnitt 9) | wird von support, options, coord gemeinsam genutzt |

Keine weitere Engine, keine Bibliothek, kein maschinelles Lernen.

## 3. Match Context (`context.js`)

Eine Funktion `ctx(m)` liefert eine je Schritt einmal gebaute, dann zwischengespeicherte Sicht (Schlüssel: Schrittzähler):

| Feld | Inhalt | Ersetzt |
|---|---|---|
| `opp[team]`, `mates[team]` | Feldspieler je Team im Zustand `normal` | dutzende `m.players.filter(…)` je Schritt |
| `runSpeed(p, {sprint, tired})` | **ein** Tempomodell, aus `movePlayer` abgeleitet (Pace, „schnell“, Kraft) | `4.6 + 2.6·pace` in `reachSpot`, `receiveSpot`, `arriveScale`, `throughTarget` |
| `pressure(p, kind)` | `nearest` (heute `pressureOn`), `front` (Gegner vor ihm), `count` (Gegner im Umkreis) | sieben Varianten mit 1,8 / 2,2 / 2,5 / 3,5 m |
| `laneRisk(p, to, speed)` | Wettrennen Ball gegen Gegner (heute `passRisk`) | Abstandsschwellen 0,85–1,5 m an sechs Stellen |
| `path` | Flugbahn des Balls einmal je Schritt (`flightPath`) | drei Schleifen |
| `phase[team]` | aus `intent.js` (Abschnitt 5) | `lostAt`, `CAUGHT_TIME` verstreut |

Schritt 3 der Roadmap führt diese Funktionen **mit den alten Parametern je Aufrufstelle** ein (bitgleich). Erst ein späterer,
gemessener Schritt vereinheitlicht die Schwellen (Schalter `CONTEXT_UNIFY`).

## 4. Rollen (`roles.js`)

Abgeleitet aus `formationEntry` (`x`, `z`) und Grundrolle, beim Anpfiff, bei `setSystem` und bei Wechseln neu – nicht gespeichert.

| Grundrolle | Feinrolle | Regel (Anteil halbe Breite/Länge, Spielwerte) |
|---|---|---|
| gk | TW | – |
| def | IV / AV | \|z\| < 0,4 → IV, sonst AV |
| mid | 6 / 8 / 10 / Flügel | \|z\| ≥ 0,5 → Flügel; sonst nach x: hinterster → 6, vorderster → 10, dazwischen 8 |
| fwd | MS / Flügelstürmer | \|z\| ≥ 0,45 → Flügelstürmer, sonst MS |

Dazu `side` (links/Mitte/rechts in Spielrichtung). Kleinfelder (4er/5er) bekommen nur, was die Formation hergibt (z. B. 2-1-1:
zwei AV-artige Verteidiger, ein 8, ein MS) – Entscheidung E3.

## 5. Team Intelligence (`intent.js`)

### 5.1 Spielphasen
Taktung 4 Hz (alle 15 Schritte, fester Schritt – deterministisch), dazu sofort bei Besitzwechsel.

| Phase | Bedingung (heutige Signale) | Unterphasen |
|---|---|---|
| `BESITZ` | eigener Besitz, länger als Umschaltfenster | Aufbau (Ball im eigenen Drittel), Vorbereitung (Mitte), Abschluss (letztes Drittel) |
| `GEGNER` | Gegner im Besitz, länger als Umschaltfenster | Hoch (Pressing), Mittelfeld, Tief – aus `planMods.pressZone`/`line` und Ballhöhe |
| `GEWINN` | Ballgewinn vor < `win` s (Vorschlag 3 s) | Konter ja/nein (Raum hinter dem Gegner, `lurking`, `fwdHold`) |
| `VERLUST` | Ballverlust vor < `loss` s (Vorschlag 3 s; heute `CAUGHT_TIME` 0,7 s) | Gegenpressing ja/nein (Nähe zum Ball, Stil, Kraft) oder Rückzug |

Besitz zählt wie in `matchlog.js` (Bestätigung 0,7 s, `CONFIRM`), damit Phase und Protokoll dieselbe Sprache sprechen.

### 5.2 Absicht
`m.intent[team] = { phase, sub, since, shape, press, tasks }`

- `shape`: Linienhöhe, Breite, Abstand der Mannschaftsteile – aus `planMods` + Phase. Hier entstehen die **dynamischen Formen**:
  Feinrollen bekommen je Phase einen Versatz zum Anker (z. B. 4-3-3 im Aufbau: 6 lässt sich zwischen die IV fallen, AV schieben hoch
  → 3-2-5; gegen den Ball: 10 rückt neben den MS → 4-4-2). Die Versätze stehen in einer Tabelle je System, nicht im Code verteilt.
- `press`: Ziel (Ballführer), Lenkrichtung (aus `funnel`), Intensität (Stil, Kraft, Spielstand), Auslöser (Abschnitt 10 Phase 3).
- `tasks`: Liste `{ kind, zone|target, prio, until }`, z. B. `UNTERSTUETZEN`, `BREITE`, `HINTERLAUFEN`, `HALBRAUM`, `STRAFRAUM`,
  `ABSICHERN`, `RESTVERTEIDIGUNG`, `PRESSEN_1`, `PRESSEN_2`, `PASSWEG_ZU`, `LINIE`, `GEGENPRESSING`, `RUECKZUG`.

Die Absicht schreibt **keine** Bewegung vor. Sie wird beim nächsten Takt neu bewertet; Aufgaben haben eine Mindestdauer
(Hysterese), damit niemand im Takt hin- und herwechselt.

## 6. Player Intelligence

### 6.1 Wahrnehmung (`perception.js`)
`perceive(m, p)` wird **nur** gerufen, wenn der Spieler entscheidet (Ball am Fuß, Freilaufen neu wählen, Pressing-Aufgabe) –
nicht je Schritt.

- **Blickfeld:** voll innerhalb eines Kegels um `p.facing` (Vorschlag 120°), außerhalb nur, was er beim letzten **Schulterblick**
  gesehen hat (Gedächtnis mit Zeitstempel; Positionen sind dann veraltet).
- **Schulterblick-Takt** aus `vision` (Vorschlag 0,4 s bei 0,9 … 1,2 s bei 0,1); unter Druck seltener.
- **Erkennen einer Option:** Chance aus `vision`, Entfernung, Druck (`ctx.pressure`), Müdigkeit; `anticipation` bestimmt, wie früh
  Bewegungen (Läufe, Steilpass-Räume) erkannt werden.
- **Determinismus:** Wahrnehmungsfehler ziehen **nicht** aus `m.rng`, sondern aus einem Hash (Spieler, Zeitfenster, Seed) – sonst
  verschiebt jede Wahrnehmung alle späteren Zufallszüge, und Messungen gegen den alten Stand werden unscharf (Entscheidung E1).
- Ergebnis: `{ mates: [{id, pos, t}], opps: [...], options: [...] }`, gültig bis zur nächsten Entscheidung.

### 6.2 Optionen (`options.js`)
Erzeugt aus der Wahrnehmung eine kurze Liste (≤ 10): Pass je wahrgenommenem Mitspieler, Steilpass (heutiges `throughTarget`),
Flanke, Schuss, Dribbling, Ball halten/abschirmen, Rückpass. Wert = Erfolgschance (aus `ctx.laneRisk`, `space.js`) × Gewinn
(Raumgewinn, Torgefahr; MODELED). Wahl: weich (Softmax), Temperatur aus Entscheidungsqualität (`vision`, Technik, Erfahrung,
Müdigkeit, Nerven) und Profil (Solist bevorzugt Dribbling, Teamplayer den sicheren Pass, Spielmacher sucht den Pass zwischen die
Linien). Zufall hier aus `m.rng` wie heute.

**Übergang:** Zuerst wird nur die **Passzielwahl** über `options.js` gemacht und an `pass()` übergeben (`targetId`, Schalter
`ONE_DECISION`); die übrige Kaskade in `aiDecide` bleibt. Danach werden Teile der Kaskade einzeln in Optionen überführt, jede gemessen.

### 6.3 Ausführung
`actions.js` führt aus: Streuung aus Technik/Passen/Druck/Müdigkeit wie heute (`pass()` Z. 535). Dadurch gilt das Beispiel aus dem
Masterprompt: erkannt, gewollt – aber nicht sauber gespielt.

### 6.4 Disziplin und Abweichung
Jeder Spieler bekommt seine Aufgabe aus `coord.js` und prüft sie mit seiner Wahrnehmung. Abweichen darf er, wenn eine eigene Option
deutlich mehr Wert hat; die Schwelle hängt an `adherence` (plan.js), Profil (Solist, Kreativ/Spielmacher), Erfahrung (Alter) und
Müdigkeit. Abweichungen werden als Ereignis `deviate` gemeldet (Analytics, Messung C).

## 7. Tactical Coordination (`coord.js`)

- **Aufgaben → Spieler** je Takt (4 Hz) über Kosten: Weg (aus `ctx.runSpeed`), Rollenpassung, aktuelle Aufgabe (Bonus fürs Behalten).
  Gierige Zuordnung nach Priorität (bei ≤ 10 Feldspielern ausreichend, keine teure Optimierung).
- **Raum-Register** `claims[team]`: belegte Laufziele mit Ablaufzeit. `supportSpot` und Läufe bestrafen Kandidaten, die ein
  Mitspieler schon beansprucht (heute nur „Mitspieler steht < 3 m daneben“, `ai.js:850`).
- **Kurzfristig bleibt `ai/team.js` zuständig** für das, was je Schritt sein muss: genau ein Jäger, Adressat holt den Ball, Abwehrlinie,
  Kopfballduell. `coord.js` legt nur fest, wer welche länger dauernde Aufgabe hat.

## 8. Messkonzept

### 8.1 Messrahmen (Roadmap-Schritt 2)
Neues Skript `scripts/qa-fis.mjs` (Name vor dem Anlegen prüfen), Arbeiter-Modus wie `qa-regress.mjs`, feste Seeds und Kader:

| Test | Aufbau | Messgrößen (Herkunft) |
|---|---|---|
| A Klasse | ein Spieler (Spielmacher-Position) Werte −0,3/+0,3 | Pässe, Passquote, Pässe zwischen die Linien, gesehene Optionen, Ballverluste des Spielers (DERIVED) |
| B Taktik | gleiche Kader, Stile × Stile | Ballbesitz, Pässe je Besitz, Höhe der Ballgewinne, Flanken, lange Bälle (MEASURED/DERIVED) |
| C Disziplin | gleiche Kader, `adherence` hoch/niedrig | Abstand zum Aufgabenpunkt, Abweichungen je Spiel, Kompaktheit (DERIVED) |
| D Pressing | Pressing gegen Kurzpass / gegen Direkt | Ballgewinne im letzten Drittel, PPDA-artig (Pässe je Abwehraktion), überspielte Pressinglinien (DERIVED) |
| E Stärke | Niveau 3 gegen 6 | Passquote, Passquote unter Druck, Entscheidungsdauer, Fehler je Spieler (DERIVED/MODELED) |
| F Umschalten | Ballgewinn/-verlust je Drittel (aus Protokoll) | Zeit bis 3 Spieler im Pressingradius, Ballrückgewinn < 5 s, Zeit bis Abschluss nach Gewinn (DERIVED) |
| G Formate | A–F auf 5er, 7er, 9er, Großfeld | wie oben |
| H Determinismus | gleicher Seed zweimal, mit/ohne Mitschrift | bitgleiche Ereignisliste (MEASURED) |
| I Rechenzeit | `scripts/engine.mjs` + Profil | ms je Spiel, µs je Schritt je Format (MEASURED) |

Basis: heutiger Stand (Schalter aus) – **vor** jeder Verhaltensänderung festgehalten (`tests/fixtures/qa-fis-baseline.json`).

### 8.2 Neue Kennzahlen (analytics.js, nur lesend)
Pressingerfolg, Gegenpressing-Rückgewinne, Umschaltzeit, Kompaktheit (Abstand der Mannschaftsteile, aus `matchlog` samples),
Tiefenläufe (gestartet/angespielt/erfolgreich), Dritter-Mann-Aktionen, gewonnene zweite Bälle, Abweichungen von Aufgaben, Fehler
je Spieler. Jede mit `src` MEASURED/DERIVED/MODELED wie die bestehenden `FIELDS`.

### 8.3 Freigabe einer Schicht
1. vitest grün, Golden unverändert bei Schalter aus. 2. `qa-regress` ohne neue Warnung bei Schalter aus. 3. Mit Schalter an: Ziel-
Kennzahl bewegt sich in die gewünschte Richtung über 2 Standardfehler, Rest im Rauschen oder erklärt. 4. Rechenzeit ≤ Budget (+20 % je Schicht, +50 % gesamt).
5. Bericht nach der Struktur A–H des Masterprompts. 6. Neue Regress-/Golden-Basis nur mit Freigabe.

## 9. Raum- und Druckmodell (`space.js`)

- Ankunftszeit je Spieler an Punkt q: Reaktion (aus `anticipation`) + Drehen (Blickrichtung) + Weg / `ctx.runSpeed` (mit
  aktueller Geschwindigkeit als Vorsprung). Kontrolle(q) = logistische Funktion der Differenz der schnellsten Ankunftszeiten
  beider Teams (MODELED, Spearman-Ansatz vereinfacht).
- Raumwert(q) = Kontrolle × Lagewert (Nähe zum Tor, Zone; MODELED).
- **Nur Kandidatenpunkte:** Freilaufen (heute 17–25 je Neuwahl), Passziele (≤ 10 je Entscheidung), Pressing-Passwege (≤ 4 je Takt).
  Kein Raster, keine Berechnung je Schritt für alle.
- Abschätzung (DERIVED): 22 Spieler × 25 Punkte × 22 Ankunftszeiten ≈ 12 000 einfache Rechnungen je Neuwahl; Neuwahl im Schnitt
  1× je 1,2 s je Spieler → ≈ 0,2 Mio. je Spielsekunde, gegenüber heute rund 60 × 22 × 22 ≈ 29 000 Abstandsrechnungen allein in
  `updateTactics` je Sekunde. Liegt im Budget, wird aber gemessen (Test I).

## 10. Technische Roadmap

| Schritt | Inhalt | Ergebnis / Prüfung |
|---|---|---|
| **2** | Messrahmen `qa-fis.mjs` (A–I), Basis heutiger Stand | Basisdatei, Bericht FIS-02 |
| **3** | `ai.js` → `sim/ai/*` + Fassade; `context.js` mit alten Parametern; doppelte Personas zusammen | **bitgleich**: Golden, Regress, vitest |
| **4** | `roles.js` (nur lesend, Anzeige im Debug-Overlay) | bitgleich |
| **5** | `intent.js` + `coord.js`: Phasen, Absicht, Aufgaben (Schalter `INTENT`) | B, D, F, I |
| **6** | `perception.js` + `options.js`: Passzielwahl (Schalter `PERCEPTION`, `ONE_DECISION`) | A, E, H, I |
| **7** | `space.js` in Freilaufen und Optionen (Schalter `SPACE`); Vereinheitlichung `CONTEXT_UNIFY` | A, B, I |
| **8** | Phase 3 nach Masterprompt: Läufe → Pressing (dritter Mann, Gegenpressing, Auslöser neu) → Abwehrkette/Abseitsfalle → Umschalten → Einzelaktionen | je Schalter |
| **9** | Fehler/Müdigkeit/Nerven auf Entscheidung, Torwart (Mitspielen, Absichern), Animationen nur wo die Sim es verlangt | je Schalter |
| **10** | Phase 4 Gesamtintegration, Phase 5 Abschlussaudit | alle Tests, Langläufe, Golden-Vergleich |

Jeder Schritt endet mit Commit, Bericht und – wo Spielwerte sich ändern – deiner Freigabe für neue Basen.

## 11. Entscheidungen vor Schritt 2 (Nutzer 2026-12-03)

| Nr. | Frage | Vorschlag | Entscheid |
|---|---|---|---|
| E1 | Wahrnehmungsfehler aus eigenem Hash statt aus `m.rng`? | Ja (saubere Messung, Determinismus bleibt) | **eigener Zufall** |
| E2 | Rechenbudget | ≤ +10 % je Schicht, insgesamt ≤ +30 % je Spiel gegenüber heute (Großfeld heute 2,9 s in Node) | **≤ +20 % je Schicht, ≤ +50 % gesamt** (Großfeld ≤ ~4,3 s in Node) |
| E3 | Feinrollen auch auf Kleinfeldern? | Ja, soweit die Formation sie hergibt | **ja, alle Formate** |
| E4 | Doppelte Personas (`aicoach.js`/`intel/philosophy.js`) in Schritt 3 zusammenlegen? | Ja, bitgleich | **ja** |
| E5 | Abgeschaltete Schichten (`MIND`-Fehler-Modell, `ZONE_SHIFT`, `BOX_ATTACK`, `FREE_MAN`, `TRICK_SENSE` …) | bleiben bis Schritt 7 als Vergleich; danach entfernen, was FIS ersetzt (je mit Bericht) | **bleiben dauerhaft** (aus) |

## 12. Abgleich mit dem Fachkompendium (Nutzer 2026-12-03, `docs/FIS-2.0-KOMPENDIUM.md`)

Das Kompendium ist die fachliche Referenz. Abgleich mit Konzept und Code (Stand Schritt 5), Kennzeichnung nach Kompendium 20.C:
**belegt** (Quelle im Kompendium), **Prinzip** (etablierte Taktik), **Modell** (eigene Modellierung), **offen** (noch nicht umgesetzt).

| Kompendium | Konzept / Code | Stand und Folge |
|---|---|---|
| 1.2 Wahrnehmung, getrennt von der Welt | `perception.js` (Schritt 6) | offen; Konzept deckt Blickrichtung, Entfernung, Druck, Übersicht ab. **Ergänzung:** Sichtbehinderung (Gegner im Blickstrahl) und Spieltempo als Faktoren aufnehmen (Modell) |
| 1.3 Antizipation: wahrgenommen / erwartet / eingetreten | heute nur nach dem Abpraller (`ANTICIPATE`) | offen; **Ergänzung:** `perception.js` führt erwartete Entwicklungen getrennt (z. B. wahrscheinlicher Passempfänger aus Körperstellung), Treffer nicht garantiert |
| 2.4 Rückmeldung Spieler → Mannschaft | Ereignis `deviate`, Absicht 4 Hz | teilweise im Konzept; **Ergänzung:** verlorener Zweikampf, überspielte Pressinglinie und vorgerückter AV lösen eine sofortige Neubewertung der Absicht aus (Kompendium 14.3) |
| 3 Dynamische Formation, Abstände | `intent.js shape` (Schritt 5 ff.), `roles.js` | Rollen ✅ (Schritt 4); Formversätze offen; Kompaktheit messbar (`qa-fis` C) |
| 4 Raumkontrolle lokal, dynamisch, debugbar | `space.js` (Schritt 7) | offen; deckt sich mit Konzept Abschnitt 9 (Ankunftszeiten mit Geschwindigkeit und Richtung) |
| 5 Läufe (Gegenbewegung, Bindungs-, Dritter-Mann-Lauf …) | `ai/support.js`, `combos.js` | teilweise; Schritt 8 |
| 6.3 Entscheidung und Ausführung trennen | `options.js` + `pass()` nur ausführen (Schritt 6) | offen; Konzept 6.2/6.3 |
| 7.3 Pressing: angreifen, absichern, Passweg | Jäger + Absicherer + zweiter Presser vorhanden; **Passweg zustellen** (`intent.js lane`) in Messung | Schritt 5 |
| 7.4 Pressingauslöser | 2026-11-20 gebaut, ohne Wirkung entfernt | offen; mit Passweg-Schicht neu messen (Schritt 8) |
| 8.2/8.3 Nach Ballverlust: Gegenpressing, Verzögerung, Rückzug – nicht starr | `intent.js counterpress` in Messung: heute **immer** die zwei Nächsten | **Ergänzung:** Entscheidung Gegenpressing / Verzögern / Rückzug nach Ballposition, Kontrolle des Gegners, eigener Überzahl und Stil (Kompendium 8.2) – nächste Teilschicht nach dieser Messung |
| 9.2 Abseitsfalle | `LINES.step` nach Rückpass | offen (Schritt 8) |
| 9.3 IFAB Regel 11 | `offside.js`: Stellung beim Pass ✅, Ausnahmen Einwurf/Abstoß/Ecke ✅, eigene Hälfte ✅, Bestrafung erst beim Spielen des Balls ✅ | **Lücken:** (1) nur nach Pässen geprüft – Abpraller von Torwart/Pfosten nach Schuss nicht (Vorteil erlangen); (2) jede Berührung eines Gegners hebt Abseits auf – nach IFAB nur bewusstes Spielen, nicht Abfälschen oder Parade; (3) Eingreifen ohne Ballberührung nicht abgebildet. Eigene Teilaufgabe in Schritt 8 (Abwehrkette/Abseits) |
| 10 Spielertypen | `profiles.js` (9 Profile) | teilweise; fehlend: Techniker, Pressingspezialist, Abräumer, Kreativer, Unerfahrener – nur über vorhandene Werte ableiten (keine neuen Attribute) |
| 11 Fehler kausal | Streuung aus Technik, Druck, Müdigkeit, Boden ✅ | Entscheidungsfehler offen (Schritt 6) |
| 12 Ermüdung körperlich/mental | Kraft wirkt auf Tempo und Streuung | mentale Ermüdung offen (Schritt 9), nur mild (Kompendium 12.2) |
| 13 Torwart | `ai/keeper.js` | Schritt 9 |
| 14 Zeitebenen, Ereignisse, Determinismus | 60 Hz / 4 Hz / bei Entscheidung; eigener Zufall für Wahrnehmung (E1) | im Konzept; Ereignis-Neubewertung ergänzt (oben) |
| 15 Messgrößen MEASURED/DERIVED/MODELED | `qa-fis`, `analytics.js` | teilweise; fehlend: vertikale Pässe, Seitenverlagerungen, Doppelpass/Dritter Mann je Spiel, Ballverlust kurz nach Gewinn – in `qa-fis` ergänzen, sobald die zugehörige Schicht kommt |
| 18 Szenarien A–H | `qa-fis` Tests A–I | Zuordnung: Szenario A ≈ D, B/C ≈ F, D ≈ B (Mauern), E offen (Abwehrkette), F ≈ A, G offen (Ermüdung), H ≈ B |
