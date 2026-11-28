# Balancing & Simulation QA – 5. BALANCING PROPOSAL

Stand 2026-11-28, Code-Stand `108647b`. **Nur Vorschläge – umgesetzt wird erst nach Freigabe (Abschnitt B), ein Parameter nach dem
anderen.** Belege: Problemliste `docs/BALANCING-QA-03-ISSUES.md` und die Berichte 01–09. Bereits umgesetzt (vom Nutzer vorgezogen):
B1, siehe `docs/BALANCING-QA-06-CHANGELOG.md`.

## 0. Vorgehen für jede Änderung

- Ausgangsstand als Commit; die Änderung als **eigene Schicht mit Schalter** (wie `BONUS_CAP`), aus = Verhalten Bit für Bit wie vorher
  (Golden unverändert).
- Vergleich an / aus mit **denselben Seeds und Kadern** (Messskripte aus Abschnitt A, Seiten im Wechsel), gepaart ausgewertet; Wirkung
  mit Standardfehler. Erst danach Golden neu, wenn die Änderung gewollt ist (nur mit Freigabe).
- **Nach jeder Änderung** die Regressionsmessung aus `docs/BALANCING-QA-10-REGRESSION.md`, damit Nebenwirkungen auf andere Befunde
  sichtbar werden.
- Echte Ligen sind **Orientierung**, keine Zielvorgabe. Zielbereiche unten sind Spielwerte, abgeleitet aus den Vergleichswerten.

Die Reihenfolge folgt den Abhängigkeiten: I15 kann I16, I17 und I2 mitverändern; deshalb zuerst I15, dann neu messen, dann die übrigen.

## 1. Vorschläge in empfohlener Reihenfolge

### V1 – Zonendeckung ohne Ball ballorientiert (I15, S2)

1. **Problem:** Spieler, die ohne Ball zum Ball gezogen werden, verteidigen besser als die Grundaufstellung.
2. **Daten:** Bericht 04 Abschnitt 7: −2,3 / −2,9 Schüsse gegen (−32 % / −24 %), +0,44 / +0,60 Tore je Spiel (Großfeld / 7er,
   je 320 gepaarte Spiele, t > 4).
3. **Parameter:** `sim/ai.js` anchor ohne Ball: Tiefe `adv · 0,22`, Breite `ball.z · 0,32`; `MIND_FX.pull` zeigt die Richtung.
4. **Änderung:** einen Schalter `ZONE_SHIFT` mit zwei Größen (Breite, Tiefe des Verschiebens zum Ball) einführen; zuerst nur die
   **Breite** in Stufen erhöhen (ein Parameter), bis zusätzlicher Zug zum Ball (Diagnose `scripts/qa-mind-diag.mjs` Variante
   „nur Zug“) keinen Vorteil mehr bringt. Danach getrennt die Tiefe.
5. **Nebenwirkungen:** weniger Schüsse insgesamt → I2 (Torarmut) kann sich verschärfen; Flügelspiel und Seitenwechsel werden
   wertvoller; Kleinfeld-Dominanz von Mauern/Konter (I16) kann sich ändern; Unterzahl (I17) kann stärker wirken.
6. **Prüfung:** `qa-mind-diag.mjs` (Zug zum Ball ≈ 0 ± 1 Standardfehler), danach Regression mit I2, I16, I17; Golden, alle Tests.

### V2 – Kleinfeld: keine Spielweise schlägt alle (I16, S1)

1. **Problem:** 5er Mauern, 7er Konter gewinnen gegen jede andere Spielweise, in jedem System und bei jeder Stärke.
2. **Daten:** Bericht 07: 5er Mauern +0,57 ± 0,09, 7er Konter +0,75 ± 0,09 (3 600 Spiele je Format); Spielweise gegen Spielweise
   durchweg positiv.
3. **Parameter:** unbekannt – zuerst messen, nicht drehen. Kandidaten aus `sim/tactics.js` STYLES (`line`, `compact`, `fwdHold`,
   `long`) wirken auf allen Plätzen gleich; auf dem Großfeld gibt es die Dominanz nicht.
4. **Änderung:** erst **nach V1 neu messen**. Bleibt die Dominanz, Diagnose wie bei der Spielintelligenz: Schüsse je Ballgewinn nach
   Höhe des Ballgewinns, Wege bis zum Abschluss, Wirkung von `fwdHold` allein (ein Stilwert auf den Wert von `ausgewogen`
   gesetzt, je Lauf). Erst dann einen einzigen Parameter vorschlagen.
5. **Nebenwirkungen:** CPU-Vereine haben feste Stile (`clubTactic`) – jede Änderung verschiebt die Kräfte zwischen Vereinen.
6. **Prüfung:** `scripts/qa-tactics.mjs` 5er und 7er, je 3 600 Spiele; Ziel: keine Spielweise mit positivem Wert gegen alle
   anderen; beste Spielweise höchstens etwa so viel wert wie eine halbe Liga nicht mehr (Spielwert, mit dem Nutzer festzulegen).

### V3 – Heimvorteil (I3, S2) – **Entscheidung des Nutzers nötig**

1. **Problem:** Die Engine hat keinen Heimvorteil; Poisson-Ligen schon (+0,3).
2. **Daten:** Engine H / U / A 34–38 / 25–35 / 32–38 % (Statistik-Bericht), echt 43,5 / 25,7 / 30,8 %, Heimtore 1,59 gegen 1,29
   (6 288 Spiele).
3. **Parameter:** keiner vorhanden (`sim/match.js` homeTeam nur Anzeige, `crowd` ohne Wirkung).
4. **Änderung:** Frage an den Nutzer: soll es einen Heimvorteil geben, und woraus (Platzkenntnis, Publikum, Schiedsrichter)? Nur
   **ein** Wirkweg mit einem Parameter, Ziel etwa +0,3 Tore Heimvorteil wie in den Poisson-Ligen (dort schon so gewählt).
5. **Nebenwirkungen:** Heimspiele zählen mehr; Zuschauer-/Stadion-Ausbau bekommt eine Spielwirkung; Freizeitliga ohne Publikum?
6. **Prüfung:** `scripts/qa-league.mjs`, Heim-/Auswärtsbilanz je Format; Tabellenstreuung unverändert.

### V4 – Torarmut auf dem Großfeld (I2, S2)

1. **Problem:** zu wenige Tore, zu viele 0:0.
2. **Daten:** 11er 1,63 Tore, 0:0 20,8 %, Remis 33 % (nach B1); echt 2,88 / 6,0 % / 25,7 %.
3. **Parameter:** offen – erst nach V1 neu messen (V1 verändert die Schusszahl). Ansatz aus ROADMAP B6 (Platzgröße gegen
   Zeitraffer-Länge).
4. **Änderung:** Diagnose der Torentstehung je Platz (Schüsse je Angriff im letzten Drittel, Torwartquote, Tore je xG 0,80);
   ein Parameter nach dem anderen.
5. **Nebenwirkungen:** mehr Tore verringern den Zufall; Stärke entscheidet mehr (r steigt).
6. **Prüfung:** Torverteilung gegen echte Ligen (Statistik-Bericht), r Stärke–Tordifferenz bleibt 0,25–0,47.

### V5 – Unterzahl auf dem Großfeld (I17, S2)

1. **Problem:** 10 gegen 11 ohne messbare Wirkung.
2. **Daten:** Bericht 08: −0,10 ± 0,08 ab Anpfiff, +0,02 ± 0,07 ab Halbzeit; 5er −0,97; echt mit Rot −0,87.
3. **Parameter:** unbekannt; Vermutung passive Zonendeckung (V1).
4. **Änderung:** erst nach V1 neu messen; bleibt es, Diagnose (Raum und Schüsse auf der Seite des Fehlenden).
5. **Nebenwirkungen:** Rote Karten werden spielentscheidend (gewollt).
6. **Prüfung:** `scripts/qa-extreme.mjs` Fälle Unterzahl, Ziel im Bereich der echten Wirkung (Orientierung −0,5 bis −1).

### V6 – Technik über 1 und Anzeige-Stärke (I18, I10, S2/S3)

1. **Problem:** Technik über 1 wirkt auf dem Großfeld kaum; die Anzeige-Stärke (V1-Gewichte) überschätzt Passen und Technik.
2. **Daten:** Bericht 08: Technik +0,3 für alle +0,04 ± 0,07, Tempo +0,65; Bericht 04 Abschnitt 6: Spielmacher bei gleicher
   Stärke −0,17 / −0,37, Technik im Sturm 0,02–0,03 je +0,1.
3. **Parameter:** `sim/skill.js` soft/errScale (Dämpfung über 1) bzw. `sim/generator.js` RATING_WEIGHTS.
4. **Änderung:** zwei getrennte Schritte, Entscheidung des Nutzers: (a) Dämpfung über 1 schwächer – Spielwirkung; oder (b)
   Gewichte V2 (vorhanden, „noch nicht in Gebrauch“) bzw. neu aus Bericht 04 Abschnitt 6 – nur Anzeige, Transfers, Poisson-Ligen.
   Nicht beides auf einmal.
5. **Nebenwirkungen:** (a) höhere Ligen werden steiler (Stärke entscheidet mehr); (b) Stärkezahlen aller Spieler ändern sich –
   Speicherstände, Transferpreise, Ligenzuordnung.
6. **Prüfung:** `scripts/qa-attr-exp.mjs` reg/types, `scripts/qa-league.mjs` r je Liga; für (b) `scripts/rating-validate.mjs`.

### V7 – Profile relativ zum Niveau (I13, S3)

1. **Problem:** ab Niveau 5 sind 82–87 % „Spielmacher“.
2. **Daten:** Bericht 04 Abschnitt 6.4.
3. **Parameter:** feste Schwellen in `sim/profiles.js` profilesOf.
4. **Änderung:** Schwellen gegen die Werte vor dem Niveau-Aufschlag rechnen (oder relativ zum Niveau); ein Schalter.
5. **Nebenwirkungen:** Spielweise der Spieler ab Liga 3 ändert sich (Passziele, Dribblings); Anzeige der Profile.
6. **Prüfung:** Profilverteilung je Niveau wie Liga 1; Regression Taktik und Werte.

### V8 – Laufende Kosten ohne Untergrenze (I19, S3) – **Regel des Nutzers nötig**

1. **Problem:** Nebenkosten buchen ins Minus ohne Folge, sonst gilt „Schulden gibt es nicht“.
2. **Daten:** Bericht 09 Abschnitt 4 (bis −564 662 €, Startweg liftTo; Mechanismus auch im Spiel möglich).
3. **Parameter:** `career/facilities.js` weeklyFacilities.
4. **Änderung:** Regel wählen: Ausbau stilllegen (keine Wirkung, keine Kosten), Vorstand greift ein, oder Schulden zulassen mit Folge.
5. **Nebenwirkungen:** Abstiege aus Profiligen werden härter oder weicher.
6. **Prüfung:** Test mit großem Ausbau und Abstieg; `scripts/qa-career.mjs`.

### V9 – Verletzungen (I20, S3)

1. **Problem:** zwei- bis dreimal so viele wie echt.
2. **Daten:** 0,037–0,054 je Einsatz gegen ≈ 0,026 je 90-Minuten-Spiel (Gurau et al. 2023, hergeleitet).
3. **Parameter:** `career/injuries.js` BASE_CHANCE 0,008, `sim/knocks.js`.
4. **Änderung:** **vorher** mit voller Spiellänge nachmessen (die Messung lief verkürzt); dann nur BASE_CHANCE, Ziel je Spielminute
   wie die Quelle.
5. **Nebenwirkungen:** Kadergröße wird weniger wichtig; Physio-Berufe und Ersatzspieler verlieren an Wert.
6. **Prüfung:** `scripts/qa-career.mjs` mit voller Spiellänge.

### V10 – Streuung der Entwicklung (I21, S3)

1. **Problem:** Liga 1 zu wenig Durchbrüche (2,9 %), Bezirksliga zu viele (22 %); Ziele 5–10 %.
2. **Daten:** `scripts/development-check.mjs` 60 Karrieren je Liga (Bericht 09 Abschnitt 2).
3. **Parameter:** Streuung von `seasonGain` (`career/development.js`), Skalierung `eloScale`.
4. **Änderung:** Streuung je Niveau angleichen – ein Parameter.
5. **Nebenwirkungen:** Jugendarbeit und Transfers verlieren bzw. gewinnen an Wert.
6. **Prüfung:** `development-check.mjs` gegen die Zielwerte im Skript.

### Später (nach V1–V4 neu bewerten)

- **I4/I5** Führungen zu sicher, Tore zu früh: Mentalität und Müdigkeit; erst nach V1 und V4 messen.
- **I6** Ballbesitz kaum beeinflussbar; mit V2 zusammen untersuchen; Vergleichswert mit Quelle nötig.
- **I7/I14** Kopfball ohne Wirkung; nach V4 (mehr Abschlüsse) neu messen.
- **I8** xG-Modell überschätzt (nur Anzeige); neu eichen, sobald AFS-Kennzahlen darauf bauen.
- **I9** Stapelung von Müdigkeit, Derby, Zweikampf in der Foulrate; mit Extremfällen nachmessen.
- **Spielintelligenz** (Bericht 04 Abschnitt 7.3): nach V1 neu aufsetzen und messen.
- **I11/I12** Messwerkzeug: Startweg für höhere Ligen ohne liftTo-Artefakte (Kassen, Ausbauten, erste Saison).

## 2. Verbindung zum Advanced Football System (Auftrag Abschnitt 12)

Vorhanden und schon nutzbar (nicht neu gebaut): Ballbesitz, Drittel-Anteile, Pässe unter Druck, Packing, Zweikämpfe, Kopfballduelle,
zweite Bälle (`sim/analytics.js` AN). Die Messskripte schreiben sie je Spiel mit (`scripts/qa-league.mjs`). Damit lassen sich ohne
neue Kennzahlen später prüfen: territoriale Dominanz gegen Erfolg (Drittel-Anteil gegen Punkte), zweite Bälle gegen Ausgang
(`loose`), Pressingresistenz (`pressPassOk` gegen Ergebnis), Wirkung taktischer Anpassungen (KI-Trainer an/aus wie in Phase 4).
Positionsflexibilität: noch keine Kennzahl – nicht gebaut.
