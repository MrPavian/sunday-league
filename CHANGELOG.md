# Änderungsprotokoll

[English version → CHANGELOG.en.md](CHANGELOG.en.md) · [Zurück zur README](README.md)

Was sich in Sunday League geändert hat – neueste Lieferung oben, in normaler Spielersprache.
Die jüngsten Wochen stehen ausführlich da, die frühen Tage des Spiels (25. September bis 6. Oktober) kompakt.
Im Spiel findest du dieselben Highlights unter **Einstellungen → Was ist neu**.

## 2027-01-02-1 – Präsident mit Schreibtisch, Bewegungen wie echt und Stimmen im Stadion

### Neu
- **Schreibtisch des Präsidenten** (career/desk.js, deskmatters.js, docs/PRESIDENT_MODE): jede Woche Anliegen, zwei Abende dafür, Geschichten über mehrere Wochen und eigene Anliegen je Ligastufe; oben die Lage auf einen Blick, die Seite „Du“ in drei Unterseiten.
- **Termine des Präsidenten:** Runden mit Stadt, Polizei und Fans, Jahreshauptversammlung mit Ämtern, Zukunftsplan, Beraterteam, Presserunden, Vier-Augen-Gespräch mit dem Trainer (career/councils.js, assembly.js, futureplan.js, experts.js, pressroom.js).
- **Sponsoring als Verhandlung** (career/sponsortalk.js): Wünsche, Gespräch und Rückfragen statt Knopfdruck; Sponsoren sitzen als Gäste auf der Tribüne.
- **Nachfolge im Präsidium** (career/succession.js): Du gibst das Amt ab, der Verein geht mit einer neuen Figur weiter.
- **Lebenswege** (career/life.js, afterwards.js, farewell.js): Menschen im Verein werden krank, hören auf, kommen zurück oder sterben; Gerettete und Verstorbene wirken im Verein nach.
- **Präsidium mit Gesichtern** (career/cabinet.js): Vize, Kasse und Jugend haben eine Meinung zu jedem Anliegen, halten zu dir oder gehen.
- **Dein Ruf** (career/standing.js) geht beim Vereinswechsel mit und bestimmt, wer dich nach einer Abwahl holt.
- **Wahlen alle drei Saisons** (career/election.js): Gegner nur mit Anlass, zwei Abende Wahlkampf, fünf Lager, Versprechen werden nachgeprüft.
- **Folgen über Jahre** (career/due.js, deskchains.js): zehn Geschichten mit 59 Stationen, die Saisons später zurückkommen und sagen, woher sie kommen.
- **Vereinsgedächtnis** (career/annals.js): Die Chronik zeigt „Wichtig“ oder „Alles“, ein Tipp auf einen Namen zeigt alles zu diesem Menschen. Spielstände brauchen nach 30 Saisons 60 bis 110 KB weniger Platz (career/slim.js).
- **Bewegungen** (render/player/motion.js `MOTION`): Laufstile, Anläufe und Schussstile je Spieler, Grätsche, Stochern, Sturz, Paraden, Antritt und Bremsen, Jubel, Gesten, Handschlag nach dem Abpfiff.
- **Leute am Spielfeldrand** (render/rim.js): Ordner, Polizei, Balljungen, Sanitäter mit Trage, Fotografen und Kameraleute, je nach Liga.
- **Stimmen** (audio/voices.js, audio/speaker.js): Zurufe und Stadionsprecher auf Deutsch und Englisch, KI-erzeugt.
- **Medien:** Interview nach dem Spiel, Runde am Moderatorentisch in höheren Ligen, Montagsausgabe der Zeitung im Vereinsheim (career/mondaypaper.js).
- **Taktik:** Gegenpressing, langer Ball auf den Zielspieler und Positionsspiel auf dem Großfeld (sim/newstyles.js), bis zu drei einstudierte Spielideen (career/playidea.js), Einzelaufgaben (sim/tasks.js), falsche Neun, eigene Vorgaben auf kleinen Plätzen, Testspiele im Sommer (career/friendlies.js).
- **18 verschiedene Plätze für die Gegner** (render/venues/looks.js), Kunstrasen, Umgebung des eigenen Platzes wählbar.
- **Tablets:** eigene Aufteilung im Querformat; Abstand der Kamera in den Einstellungen wählbar.

### Geändert
- **Ligen in echter Größe** mit Aufsteigern, Absteigern und Relegation (career/relegation.js, realleagues.js); im Pokal spielen die Vereine aus den Ligen mit.
- **Echte Preise** für Ausbauten mit Zuschüssen und höheren Einnahmen (career/facilities.js), ebenso am Schreibtisch.
- **Standards** (sim/lineup.js): Beide Teams stellen sich auf, bevor es weitergeht; nach einem Tor traben alle zurück.
- **Grafik:** kräftigere Farben auf Rasen, Tornetze, Mastschatten am Abend, klarer Regen, mattere Asche, sichtbare Linien im Schnee, unscharfe Kulisse in Wiederholungen, eigene Pixel-Symbole in den Menüs.
- **Sparsamer:** im Spiel höchstens jedes zweite Bild auf schnellen Bildschirmen (render/pace.js), weniger Zeichenaufrufe (render/merge.js).
- **Chronik:** Wiederholungen eines Jahres stehen in einer Zeile.

### Behoben
- Das Spiel **fror ein** nach zwei Kapitänswechseln; die **Karriere steckte fest**, wenn ein umworbenes Talent hochgezogen wurde. Beschädigte Spielstände werden beim Laden repariert.
- Als Präsident fehlte nach dem Abpfiff **„Weiter“** auf dem Handy.
- Ausgewechselte liefen im Hinterhof durch die Mauer, Einwerfer glitten, Polizisten liefen auf der Stelle; der Ball fliegt nach dem Toraus sichtbar in den Fangzaun.
- **Spielstände** sind gegen halbes Speichern gesichert; die technische Prüfung steht in docs/audits/SUNDAY_LEAGUE_TECHNICAL_AUDIT.md.

## 2026-12-28-1 – Als Präsident starten, neue Berufe und eine Spielerwelt, die älter wird

### Neu
- **Als Präsident starten:** dritte Rolle beim Anlegen der Karriere neben Spielertrainer und Trainer; der erste Trainer kostet kein Handgeld.
- **35 neue Berufe** (data/names.js, data/jobs.js), 27 davon mit Vorteil auf dem Platz; Spieler neuer Karrieren können sie haben (Namensauflage 11/12), alte Spielstände bleiben gleich. Der Beruf der eigenen Figur hilft dem Verein, in jeder Rolle: Verletzte schneller zurück, bessere Stimmung, 3 % mehr von den Sponsoren, Ausbauten 5 % günstiger oder eine schnellere A-Jugend.
- **Spielerwelt erneuert sich** (career/renewal.js): Wer das Höchstalter seiner Klasse überschreitet, hört auf, ein Jüngerer rückt nach. Wer zum eigenen Verein gehört oder gehörte, bleibt derselbe Mensch; alte Spielstände wechseln im nächsten Sommer.
- **Rasenheizung** wirkt im Spiel (career/weather.js, career/platz.js): kein Schnee und kein Frost auf dem Spielfeld – im eigenen Verein, wenn gebaut, bei Gegnern ab der 2. Liga.

### Geändert
- **Schnee** (career/weather.js `SNOW_DRAIN`, `SNOW_PASS`): Laufen kostet 15 % mehr Kraft, Pässe geraten öfter zu kurz.
- **Nasser Boden** (sim/incidents.js `wetSurface`): Der Platz wird nicht mehr holpriger, und Pässe kommen schneller an als gedacht. Auf dem Großfeld fallen bei Regen wieder so viele Tore wie im Trockenen (gemessen 2,3 statt 1,8 je Spiel, trocken 2,4).
- **Pfützen** nur noch auf Parkplatz, Hinterhof, Park, Asche und Rasenplatz.
- **Profis** ab der 3. Liga sagen rund 1 % der Wochen ab statt 14–22 % und aus anderen Gründen als in der Kreisliga.
- **Trainerbefehle** auf kleinen Plätzen: „Zentrum zumachen“ sanfter, „Nach außen lenken“ erst im 11 gegen 11.

### Behoben
- Die **Gerüchteküche** nannte zu niedrige Stärken; **Rohdiamanten** kamen in höheren Ligen viel zu oft.
- Der **Saisonwechsel** konnte abbrechen, wenn ein Spieler des Relegationsgegners in der eigenen A-Jugend stand; Meldungen vor der Winterpause gingen verloren.
- **Anzeige:** abgeschnittene Namen auf Kaderkarten, „undefined“ im Liveticker, überlaufende Zeitung im Hochformat, verdeckte Beschriftung auf der Taktiktafel; Bedienhilfen verbessert (Kontrast, Knopfgröße, Tastatur).
- Alles aus dem Master-Test: docs/MASTERTEST-02-ERGEBNIS.md.

## 2026-12-27-1 – Kameraregie, Ton im Raum, Schiedsrichter im Team und echterer Fußball auf dem Großfeld

### Neu
- **Kameraregie** (render/cameraplan.js `CAMERA_PLAN`, docs/TAKTIK-KERN-31-REGIE.md): Torjubel, Ecken, nahe Freistöße, Karten, Wechsel und knappe Fehlschüsse im Bild; Schalter in den Einstellungen, bei reduzierter Bewegung von selbst aus.
- **Beste Szenen** nach dem Abpfiff und **Tor des Monats** im Kreisblatt (sim/bestscenes.js, career/goalofmonth.js, ROADMAP 65).
- **Ton nach Ort** und **Zurufe der Spieler** (audio/place.js `PLACE`, render/calls.js `CALLS`, docs/TAKTIK-KERN-32-TON.md): Entfernung, Hall im Stadion, Stimme und Sprechblase.
- **Schiedsrichtergespann** (sim/officials.js, sim/var.js, docs/TAKTIK-KERN-26 bis 28): Assistenten ab der Kreisliga A, vierter Offizieller ab der 3. Liga, Videobeweis ab der 2. Liga; der Schiedsrichter hat ein Sichtfeld.
- **Rückwärtslauf und Seitschritt** in 3D (render/player/heading.js `BACKSTEP`).

### Geändert
- **Großfeld** (docs/TAKTIK-KERN-05 bis 30): kompakter Block, ruhigerer Aufbau, mehr Aktionen im Strafraum, mehr Kopfballtore, Ecken wie im echten Spiel, Mann- und Raumdeckung, Pressing je Spielweise, abgefälschte Schüsse, Torwart nach echten Schüssen, spätere Wechsel der KI.
- **Sportplatz**: Das Flügelspiel flankt nur noch mit Mitspieler im Strafraum. **Platzbonus** für passende Spielweisen kleiner.
- **Körperkontakt** (sim/contact.js `CONTACT`) auf allen Plätzen; fester Standfuß beim Laufen; Aufwärmen erst ab etwa Minute 25.

### Behoben
- Der Befehl **„Über links/rechts“** schadete der eigenen Mannschaft auf dem Großfeld (sim/sidefocus.js `SIDE_FOCUS`).
- Figuren steckten im Boden, in Stufen oder ineinander; Zuschauer versanken in der Tribüne (alle Plätze vermessen).
- Die **Tabelle** wurde auf manchen Bildschirmen abgeschnitten; „Knapp verloren“ kommt nur noch bei einem Tor Unterschied.

## 2026-12-23-1 – Höhepunkte und Zeitlupe, echter am Ball, kürzere Spiele auf dem Großfeld

### Neu
- **Höhepunkte in 3D** (sim/highlights.js, sim/replay.js, ROADMAP 64): Auswahl Ganzes Spiel (Voreinstellung), Alles Wichtige, Höhepunkte, Nur Tore. Das Ergebnis ist in jeder Ansicht dasselbe.
- **Tor-Wiederholung** (ROADMAP 65): Zeitlupe aus einer zweiten Kamera, überspringbar, voreingestellt aus.
- **Fußflächen** (sim/footwork.js `FOOT`, docs/AUDIT-REALISM-2.0.md 4b): eigene Bewegungen für Innenseite, Innenspann, Spann, Außenrist, Picke und Hacke; Drehrichtung nach Fuß, Tempo und Genauigkeit nach Fläche, je Platz ausgeglichen.

### Geändert
- **Ballannahme** (sim/firsttouch.js `FIRST_TOUCH`, docs/TAKTIK-KERN-08-VERTEILUNG.md 3c): Fehlerquote nach Richtung, Höhe und Gegnerdruck; insgesamt etwa gleich viele Fehler.
- **Großfeld** 2 × 4 statt 2 × 5 Minuten; **Ermüdung** für kurze Spiele neu eingemessen (etwa −20 % schnelle Läufe zum Ende).
- **Schusswahl** nach Chancenwert und **Torwart** gegen Fernschüsse (Großfeld, ROADMAP 62).

### Behoben
- Der **Liveticker** stürzte in etwa jedem zehnten Spiel ab (leere Textzeile, seit 2026-12-20).
- In 3D schossen **Rechtsfüße mit dem linken Bein** und umgekehrt; „Zieht nach innen“ galt auf der verkehrten Seite.

## 2026-12-21-1 – Flügelspiel mit Plan, Torwart und Zweikämpfe lebendiger

### Geändert
- **Flügelspiel-Umbau** (sim/wing.js `WING_REBUILD`, ROADMAP 54, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 23): Teams mit Spielstil Flügelspiel flanken auf dem Großfeld nur mit Abnehmer im Strafraum. Gemessen (200 Paare): Tore 1,34 → 1,64, Schüsse 9,4 → 10,6, Flanken ins Leere 3,6 → 0,8 je Spiel.
- **Doppelpass** (sim/combos.js, ROADMAP 55, Abschnitt 24): sicherer Rückpass und Lauf hinter die Kette gemessen, beide ohne Wirkung auf Tore – aus, Spiel unverändert.
- **Torwart** (render/reactions.js `ONE_HAND`, `BLOCK_DIVE`; ROADMAP 57): einhändige Parade bei hohen Bällen, Breitmachen vor dem Dribbler.
- **Zweikämpfe** (render/reactions.js `slideDodger`, `HOLD`): Sprung über die Grätsche, Halten am Trikot ohne Foul. Nur Darstellung, Simulation bitgleich.

## 2026-12-20-1 – Vereinsgeschichte, Trainer-Editor, Barrierefreiheit und neue Töne

### Geändert
- **Vereinsgeschichte** (career/records.js, Fotowand in clubhouse/club.js, ROADMAP 39/40): Vereinsrekorde mit Ansage und Museum, Fotowand je Saison.
- **Krisen und Mitsprache** (career/clubarcs.js, career/council.js, Ersatzkapitän in captain.js; ROADMAP 43/44): drei Vereinsgeschichten (Sponsor, Platz, Talent), Spielerrat, Ersatzkapitän.
- **Trainer-Editor und Schuhe** (CoachCreator.js, render/player/model.js `BOOT_MODELS`): Frisur, Halbglatze, Größe, Statur, sechs Schuhmodelle.
- **Barrierefreiheit** (docs/BARRIEREFREIHEIT.md, ROADMAP 58): Textgröße, Bewegung reduzieren, hoher Kontrast, getrennte Lautstärken, Meldungen zum Nachlesen, Gewitter ohne Flackern; Lautstärke-Fehler (NaN) behoben.
- **Neue Töne** (audio/Sound.js, ROADMAP 60): Abseits-Doppelpfiff, Block, Bande, Sorge bei Verletzung, Taktik-Hinweis.
- **Liveticker** (sim/commentary.js, sim/touchline.js, ROADMAP 56): mehr Fassungen, geblockter Schuss, Stimmen am Platz, Wetter, Frage bei Platzverweis.
- **3D und Einblendungen** (render/coaches.js, render/reactions.js `RUDEL`, ds.css-Kurven; ROADMAP 57/59): Trainer bei Großchancen, Rudelbildung bei Rot, weiche Einblendungen. Simulation unverändert (bitgleich).

## 2026-12-19-2 – Taktik sichtbar: Wirkung im Menü, Hinweise im Spiel, ein Satz zum Spiel

### Geändert
- **Befehlswirkung im Taktik-Blatt** (sim/commands.js `ORDER_EFFECT`, ROADMAP Punkt 50): gemessene Wirkung je Befehl (Großfeld, 200 Spielpaare), nur gesicherte und spürbare Unterschiede; gut grün, schlecht rot.
- **Taktik sichtbar** (sim/orderfeedback.js, Punkt 49): kurzer Hinweis, wenn ein eigener Befehl greift – Pressing, Block, Ball läuft, Konter, Flanke, Doppelpass, Steilpass; im Spiel und im Liveticker, höchstens alle 5 % der Spielzeit.
- **„Tempo rein“** (philosophy.js `TEMPO_UP`, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitt 20): mit Lust auf den Pass in die Tiefe; Schüsse +0,99, Steilpässe +5,6, Tore +0,23.
- **Ein Satz zum Spiel** (sim/verdict.js, Punkt 51): auf der Titelseite nach dem Abpfiff und am Ende des Livetickers.
- **Startseite**: Verletzte mit Dauer (Punkt 52).
- Gemessen ohne Nutzen und als großer Umbau in die ROADMAP: Flügelteams (Punkt 54), Doppelpässe (Punkt 55). Tests auf GitHub auf 8 Maschinen verteilt.

## 2026-12-19-1 – Fußball mit Plan: Befehle wirken, klügere Gegner, Spieldaten

### Geändert
- **Befehle wirken** (docs/FIS-2.0-45-ANGRIFF-2.md, Abschnitte 12–19, je 200 gemessene Spielpaare auf dem Großfeld): „Sicher“ und „Ball halten“ mit sicherem Aufbau (Ballbesitz +2,4 / +3,1 Punkte), „Tempo raus“ als ruhiger Aufbau (Gegentore −0,39), „Konter absichern“ mit einem Zusteller mehr (Gegentore −0,31), „Tief stehen“ spielt nach Ballgewinn sicher heraus (Gegentore +0,15 → −0,28), „Über außen“ flankt nur mit Abnehmer (Tore −0,63 → ±0), „Kombinieren“ ohne Passquoten-Verlust (−8 → −2 Punkte). Hohes Pressing bekommt einen Preis („frei durch“).
- **KI-Trainer mit Aufholjagd**: Im Rückstand stellt der Gegnertrainer je nach Typ um; Halbzeitführungen auf dem Großfeld seltener gehalten (82,6 → 76,8 %, echt 69–74 %).
- **Spiel auf dem Großfeld** (FIS 2.0): Abseits nach IFAB-Regel 11, Läufe und Abseitsfalle an der letzten Linie, Pass in die Tiefe, Restverteidigung, Mittelfeld rückt vorausschauend nach, Abstoß abgesichert. Längere Halbzeiten auf 9er und Großfeld, Nachspielzeit, Heimvorteil durch Platzgewöhnung.
- **Spielertypen und Entscheidungen**: Wandspieler, Abfangjäger, Vollstrecker, Pressingspezialist, Hitzkopf, Abgezockter, Nervös, Kämpfer, Mannschaftsspieler; Pass-, Schuss- und Dribbelwahl nach Wert; Fehler, die menschlich wirken; Kraftverlauf nachgeeicht (Rückgang schneller Läufe 35–45 %, Mohr 2003).
- **Gegnertrainer mit Handschrift** (Scouting, Gegenmittel), **Halbzeitansprache** mit Wirkung je Persönlichkeit.
- **Spieldaten** (Packing, Druck, Zweikämpfe, zweite Bälle, xG/xA, Territorium) im Spielbericht, auf der Spielerkarte und in der Tabelle; **Liveticker mit Bild** (Szenen, Druck-Leiste, xG); Hinweise des Co-Trainers aus den Daten.
- **Balancing**: Messrahmen und Regressionsprüfung der Simulation, xG je Platz geeicht, Boni kappen Werte nicht mehr, leere Kasse je Schwierigkeitsgrad, Spieler meiden Hindernisse (Jackenhaufen, Kisten, Bänke), schnellere Rechnung.

## 2026-11-22-1 – Gameplay 2.0: Charakter auf dem Platz, Kapitän, Stimmung im Spiel

### Geändert
- **Abwehrkette auf einer Linie** (Punkt 25, sim/ai.js LINES): Großfeld mit Abseits, Abstand vorderster–hinterster Verteidiger 6,0 → 4,7 m.
- **Neue Bewegungen** (Punkt 27): Ballannahme Brust/Oberschenkel, Mauer springt, Schuh binden. Schulter an Schulter gebaut, gemessen und verworfen (Punkt 26).
- **Torwart bei der letzten Ecke** (Punkt 28): geht in der letzten Minute bei einem Tor Rückstand mit nach vorn. Offenere Schlussphase gemessen und verworfen (Ausgleich seltener).
- **Spielerpersönlichkeit** (Punkt 29, sim/habits.js): starker Fuß (21 % Linksfüße, Carey u. a. 2001), „zieht nach innen“, Block „Spielweise“ auf der Spielerkarte. Ecken-Test 7er-Feld auf 48 Spiele (Nutzerentscheid).
- **Momente mit Stimmung** (Punkt 33, render/mood.js): Schlussphase lauter, Stille und Nahaufnahme beim Elfmeter, Raunen bei knapp vorbei.
- **Kleine Geschichten** (Punkt 34, career/storylines.js): Laufschrift zum Anpfiff, Zeilen im Ticker, Anlass im Torkommentar.
- **Entscheidungsmomente im Liveticker** (Punkt 36): Elfmeterschütze, Freistoß-Variante, Gelb-Rot droht (vorsichtig: Fouls 1,7 → 0,3 je Spiel).
- **Kapitän** (Punkt 41, career/captain.js) und **Freundschaften/Grüppchen** (Punkt 42, career/friends.js).

## 2026-11-20-1 – Gameplay 2.0: klügeres Spiel, echte Ballphysik, Schlüsselszenen

### Geändert
- **Entscheidungen der KI** (Gameplay 2.0, Punkt 19): sicherere Pässe (Passweg-Prüfung), weniger Ballklau im Vorbeigehen, Abspiel statt endlosem Dribbeln (CARRY_PASS).
- **Freilaufen und Abpraller** (Punkte 20, 21): Mitspieler bieten sich in freien Räumen an; Spieler laufen dorthin, wo ein Abpraller oder geklärter Ball hinkommt.
- **Trägheit** (Punkt 22): Beschleunigen 6,5 m/s², Bremsen 9 m/s², Drehen begrenzt (Harper 2019: 6–9 m/s²; PubMed 33331801). Doppelpässe und Ablagen nachjustiert.
- **Ballphysik** (Punkt 23): Luftwiderstand c_D 0,2 und Magnus-Effekt nach Goff & Carré 2009 (Am. J. Phys. 77, 1020), Effet bis rund 600 U/min (Goff 2010, Physics Today 63/7), Flatterball als Spielwert. Torwart, Schusshöhe und Abfälscher angepasst, damit die Torquote bleibt (Nutzerentscheid).
- **Ecken mit Effet**: Vorhalt und Streuung nicht mehr hinter die Grundlinie (direkt ins Aus auf dem Rasenplatz 29 → 21 %).
- **Untergrund** (Punkt 24, sim/ground.js): Pfützen bei Regen (dieselben in Grafik und Spiel), feste Buckel auf holprigen Böden, Absprung je Boden; Rasen springt nach FIFA-Prüfung 0,6 m aus 2 m. Einwurf: Gegner werden nicht mehr in die Trainerbank geschoben.
- **Schlüsselszenen** (Punkt 32, sim/keyscene.js): vierte Tempostufe, Zeitraffer × 4 zwischen den Szenen; Großfeld rund 36 % kürzer, 98–99 % der Schüsse in normalem Tempo.
- **Wechsel als Gespräch** (Punkt 35, sim/subtalk.js): Wechselkarte des Co-Trainers (Ja / Selbst aussuchen / Nein); im Liveticker Wechselfrage mit Rat und Regeln und Knopf „Wechseln“ (Nutzerwunsch).
- „Was ist neu“ schließt sich, sobald ein Spiel beginnt.

### Tests
- `tests/commands.test.js` „balls in behind“: 24 statt 8 Spiele, Schwelle unverändert (mit Zustimmung des Nutzers).
- `tests/combos.test.js` Doppelpass-Quote: über 0,55 statt 0,6 (mit Zustimmung des Nutzers; gemessen 0,59–0,63 über 4 × 240 Spiele).
- Kopfball- und Begleit-Tests angepasst (mit Zustimmung des Nutzers, Commit c4296c3).
- Neu: `tests/ground.test.js`, `tests/keyscene.test.js`, `tests/subtalk.test.js`. Golden-Fixtures neu erzeugt.

## 2026-11-16-1 – Sauberere Kopfbälle nach Flanken

### Geändert
- **Kopfbälle** (Gameplay-Check, ROADMAP 11.18 Punkt 6): Die Chance auf einen sauber getroffenen Kopfball steigt von 0,35 + 0,4 · Können auf 0,5 + 0,4 · Können (actions.js HEAD_CLEAN, Spielwert); Bedrängnis zählt weiter. Vorher wurden 40–64 % der Kopfbälle nahe am Tor nur gestreift.
- Gemessen (scripts/match-audit.mjs, 60 Spiele je Form, gleich starke Teams): Kopfballtore an allen Toren 3 / 5 / 6 % → 4 / 7 / 7 % (7er / 9er / Großfeld; Premier League 13–21 %). Tore, Torschüsse und Unentschieden praktisch unverändert.
- Verworfen nach Rücksprache: Großfeld torreicher machen (Ziel 2,5 Tore). Der Regler für mehr Zug zum Tor wirkte dort nicht, eine längere Halbzeit wollte der Nutzer nicht.

## 2026-11-15-9 – Startseite, Trikot-Editor und Transfers aufgeräumt

### Geändert
- **Transfers** (vom Nutzer: zu versteckt): eigener Reiter neben dem Kader (Mannschaft: Kader, Transfers, Aufstellung & Taktik, Training & Teams). Kachel „Transfermarkt“ auf der Startseite (Frist, Gerüchte, Angebote), Zähler an „Mannschaft“ für neue Gerüchte und offene Angebote (transfers.js transferNews; gesehen, sobald der Reiter offen war).
- **Startseite** (ROADMAP 11.18 Punkt 3): Anpfiff direkt unter den Fakten zum Spiel – im Hochformat jetzt auf dem ersten Bildschirm (vorher nach rund zwei Bildschirmen). Beim Sommerturnier ist „Selbst ausrichten“ aufklappbar.
- **Trikot-Editor**: erst den Teil wählen (Trikot, 2.–4. Farbe, Hose, Stutzen), dann eine Palette. Gezählt bei einer neuen Karriere: 81 statt 136 Knöpfe, Seite 2.125 statt 2.793 Pixel hoch.

### Tests
- `tests/clubnav.test.js`: „Teams“ steht jetzt bei den umgeleiteten Namen (Teil von „Training & Teams“), „Transfers“ nicht mehr (wieder eigener Reiter).
- Browser-Tests: Klicks auf „Teams“ gehen auf „Training“, der Transfer-Test klickt auf „Transfers“; Reiterliste angepasst.
- Neu: `tests/transfernews.test.js`.
- `scripts/e2e/modes.mjs` (Gründung): tippt vor der Farbwahl auf „Stutzen“ bzw. „Trikot“; geprüft wird weiter, dass die Scrollposition bleibt und das Auswärtstrikot gespeichert wird.

## 2026-11-15-8 – Trainer an der Seitenlinie

### Neu
- **Trainer an der Seitenlinie** (ROADMAP 11.18 Punkt 16, vom Nutzer gewünscht): Auf Rasen- und Ascheplatz stehen beide Trainer in ihrer Coaching-Zone vor ihrer Bank (neue Mannschaftsbänke an der sichtbaren Seitenlinie; vom Nutzer: Trainer stehen vor den Trainerbänken). Gesten: reinrufen, Laufwege zeigen, scheuchen; Jubel beim Tor, Kopfschütteln beim Gegentor, Reklamieren bei Fouls (render/coaches.js).
- **Hitze** (coachrival.js): ab 2 wilder (abwinken, reklamieren), ab 3 Zusammenstöße (sim/coachclash.js): je heißer, desto früher (7 − Hitze Fouls, mindestens 2). Beim ersten Mal trennt der Schiri, beim zweiten Gelb für beide, beim dritten Gelb-Rot – der Trainer geht auf die Tribüne (IFAB Regel 12: Karten auch für Teamoffizielle). Liveticker-Zeilen dazu. Ohne Spielzufall, nur Zähler; Grenzen Spielwerte.
- **Platzwart entfernt** (vom Nutzer): Er lief mit dem Kreidewagen das ganze Spiel über an der Linie auf und ab. Der Linienrichter aus dem Verein bleibt.
- **Spielertrainer** (vom Nutzer): Steht er selbst auf dem Platz, ist an der Linie niemand; auf der Bank oder nach der Auswechslung steht er dort, vom Platz gestellt geht er ganz.
- Auf Sportplatz und Großfeld liegt keine Seitenlinie im Bild, dort keine Trainer. Testschalter `?coaches=clash` (hitziges Duell) und `?coaches=0`.
- Grafik-Budget mit dem Nutzer angehoben (2026-11-15): Ascheplatz 80 Draw Calls und 27.000 Dreiecke (gemessen 78 / 26,3 Tsd.), Rasenplatz 36.500 Dreiecke (gemessen 35,7 Tsd.).

### Tests
- `tests/staff_move.test.js`: prüft nur noch den Linienrichter (Platzwart entfernt).
- Neu: `tests/coaches.test.js` (Orte, Aussehen, Gesten, Zusammenstoß in der Simulation).
- `scripts/e2e/modes.mjs`: Grafik-Budget Ascheplatz [76, 26000] → [80, 27000], Rasenplatz [108, 35000] → [108, 36500] (vom Nutzer freigegeben).

## 2026-11-15-7 – Legende im Vorstand, feste Nummern beim Gegner

### Neu
- **Legende im Vorstand** (ROADMAP 11.18 Punkt 14): frühestens zwei Saisons nach dem Abschied, einmal je Saison, höchstens eine Legende im Vorstand. Zusage: Rückhalt +3, Stimmung +0,02, Vermerk im Museum (Spielwerte).
- **Feste Rückennummern bei allen Vereinen nach Rolle** (vom Nutzer gewünscht, numbers.js wishes/clubNumbers): Torwart 1 (zweiter Torwart 12 oder 22), Spielmacher 10 (Profil Spielmacher oder bester Passgeber im Mittelfeld), defensiver Mittelfeldspieler 6, Mittelstürmer 9 (bester Abschluss im Angriff), Flügel 7 und 11, Innenverteidiger 4 und 5, Außenverteidiger 2 und 3. Abwechslung: jeder Fünfte tauscht die ersten beiden Wünsche, jeder Zwanzigste trägt eine Lieblingsnummer, übrige Nummern fest zwischen 12 und 33 (Spielwerte, fest je Spieler). Gegner ohne Spielstand, die Stärksten wählen zuerst. Bereits vergebene Nummern im eigenen Verein bleiben. Aushilfen beider Teams tragen Nummern ab 40.

### Tests
- `tests/numbers.test.js`: Der Test „der Gegner trägt keine festen Nummern“ prüft jetzt das neue Verhalten (feste, eindeutige Nummern beim Gegner); neuer Fall für clubNumbers.
- `tests/legends.test.js`: neuer Fall für die Legende im Vorstand.

## 2026-11-15-6 – Trainer-Rivale: hitzige Duelle, Abwerben, Lehrgang

### Neu
- **Hitze im Spiel** (ROADMAP 11.18 Punkt 12): Ab Hitze 3 (von 5) gilt das Duell mit dem Trainer-Rivalen als Derby (sim: mehr Fouls, Grätschen, Karten).
- **Abwerben** (ab Hitze 2, einmal je Saison): einer der vier Besten bekommt eine Nachricht. Bleib-Appell, freie Wahl (50 % geht er, mit Ablöse in den Profiligen) oder Beschwerde beim Verband (Hitze +2, Rückhalt −1).
- **Trainerlehrgang** (einmal je Saison): zusammensitzen kühlt meist ab, stehen bleiben heizt an.
- Alle Grenzen und Anteile sind Spielwerte.

### Tests
- `tests/coachrival.test.js`: Hitzegrenze fürs Derby, Abwerben erst ab Hitze 2, alle Antworten laufen.

## 2026-11-15-5 – Flutlicht-Ausfall im Spiel zu sehen

### Neu
- **Flutlicht-Ausfall sichtbar** (ROADMAP 11.18 Punkt 13): Wer beim Ereignis „Flutlicht fällt aus“ im Halbdunkel weitertrainiert, spielt das Heimspiel dieser Woche am Abend, und die Hälfte auf der Seite des toten Masts liegt im Halbdunkel. Zur Mitte hin läuft es über das letzte Viertel weich aus. Deckkraft 0,45 (Spielwert). Testschalter `?mast=0`.

### Tests
- `tests/floodlight_failure.test.js`: Halbdunkel nur beim Heimspiel dieser Woche und nur ohne Reparatur.

## 2026-11-15-4 – Linienrichter und Platzwart bewegen sich

### Neu
- **Bewegte Figuren am Spieltag** (ROADMAP 11.18 Punkt 13, vom Nutzer gewünscht): Der Linienrichter aus dem Verein läuft auf Höhe des Balls mit (in seiner Hälfte, 4,5 m/s), der Platzwart schiebt den Kreidewagen mit 0,6 m/s auf und ab. Tempo und Wippen sind Spielwerte; reine Darstellung, kein Spielzufall.
- Jede Figur ist jetzt ein eigenes Mesh mit Farben in den Ecken (props.js bakeFigure). Grafik-Budget gemessen: Ascheplatz 76 Draw Calls (Grenze 76, vorher 72), Rasenplatz 104 (Grenze 108), Dreiecke unverändert.

### Tests
- Neu: `tests/staff_move.test.js` (je Figur ein Mesh, nicht verschmelzbar, Laufbereich hinter der Seitenlinie).

## 2026-11-15-3 – Dein Trainer-Rivale hat ein Gesicht

### Neu
- **Porträt des Trainer-Rivalen** (ROADMAP 11.18 Punkt 12) unter Vereinsleben → Rivalen, Jacke in der Trikotfarbe seines Vereins. Haut, Haare, Glatze und Bart ergeben sich fest aus dem Namen (coachrival.js rivalLook), ohne den Spielzufall; Anteile für Glatze, Bart und graue Haare sind Spielwerte.

### Tests
- `tests/coachrival.test.js`: Gesicht fest je Name, verschieden je Name, ohne Rivalen keins.

## 2026-11-15-2 – Weniger Reiter in Mannschaft und Verein

### Geändert
- **Reiter zusammengelegt** (ROADMAP 11.18 Punkt 3, vom Nutzer gewünscht): Mannschaft hat Kader & Transfers, Aufstellung & Taktik, Training, Teams; Verein hat Kasse & Anlage, Vereinsleben & Museum, Trikot & Wappen, Du. Die Teile stehen untereinander mit Überschrift.
- Alte Sprungziele (Taktik, Transfers, Anlage, Museum) führen auf den neuen Reiter und scrollen zum Teil: Vitrine und Kreisblatt im Vereinsheim, Taktiktafel, Tutorial, Präsidium.
- Am Handy stehen vier Reiter als Raster 2 × 2 (vorher liefen lange Namen aus dem Bild).

### Tests
- `tests/clubnav.test.js`: Transfers, Taktik, Anlage und Museum stehen jetzt bei den alten Namen, die über resolveTab auf einen Reiter führen (wie Jugend, Frauen, Alte Herren).
- Browser-Tests: Klicks auf die alten Reiter gehen auf die neuen (`scripts/e2e/modes.mjs`, `ui/core.mjs`, `ui/platz.mjs`, `ui/transfers.mjs`).

## 2026-11-15-1 – Pressekonferenz: Abstiegskampf, Pokal und dein Auftreten

### Neu
- **Abstiegskampf** (ab der Regionalliga, letztes Saisondrittel, letzte drei Plätze, einmal je Saison): „Wir bleiben drin“ bringt Fans (+2 im Förderverein) und Stimmung oder kostet Rückhalt; Selbstkritik bringt Rückhalt (+2), kostet Stimmung; Ausreden kosten Rückhalt und Fans.
- **Pokal** (bis zwei Wochen vor der nächsten Runde, einmal je Runde): Pokal betonen bringt Fans und Stimmung, Rotation ankündigen bringt Rückhalt und kostet einen Fan.
- **Auftreten** (einmal je Saison, nur Lebemann, Geschäftsmann, Wohltäter oder Sparfuchs aus dem Privatleben): Frage je Typus, Antworten wirken auf Fans und Rückhalt.
- Fans = Mitglieder im Förderverein (je 1 € pro Woche). Alle Wirkungen sind Spielwerte.

### Tests
- `tests/presse.test.js` erweitert (drei neue Fälle).

### Messung
- **Ecken:** Tore binnen 8 s nach einer Ecke 11,1 / 7,6 / 9,6 % (7er / 9er / Großfeld, je 240 Spiele; Profis rund 3 %). Mehr Raumdeckung, schwächere Kopfbälle und ein Beinblock änderten daran kaum etwas und wurden zurückgenommen.
- **Seltene Ereignisse:** Die elf Ereignisse, die in der Zählung nie vorkamen, scheitern an der Messung, nicht am Spiel (neuer Test `tests/event_reach.test.js`).

## 2026-11-14-5 – Mehr Abwechslung in der Mannschaftsgruppe

### Geändert
- **Chat-Antworten** (ROADMAP 11.18 Punkt 9): Gezählt hatten die kürzesten Listen zwei bis vier Fassungen. Jetzt: verletzt 4 → 8, nachgehakt ja 3 → 7 und nein 3 → 7, neu dabei 3 → 7, Absage 3 → 6 (Legende 2 → 4, Star 2 → 4), Abschied 2 → 5.
- Die Auswahl zieht wie bisher genau einmal aus dem Wochen-Zufall; mehr Fassungen ändern nur den Text.

### Messung
- **Einwürfe:** `scripts/throwin-check.mjs` zählte jede Unterbrechung binnen 5 s als Ballverlust, auch Fouls am eigenen Spieler. Richtig gezählt behalten die Teams den Ball in 42–52 % (Premier League 2018/19: 54 %, Stone, Smith & Barry 2021). Keine Änderung an der Simulation.

## 2026-11-14-4 – Neue Ereignisse für Nationalteam und Fans

### Neu
- **Zählung** (ROADMAP 11.18 Punkt 8) nach Bedingung und Text der 216 ziehbaren Ereignisse: Nationalteam keines, Fans 7, davon die meisten erst ab der Regionalliga oder als Folge der Fanclub-Gründung.
- **Nationalteam:** Der Vorstand sorgt sich um den Trainer im Nebenamt (Co-Trainer übernimmt, Versprechen oder Amt niederlegen). Ein nominierter Spieler (ab Stufe 9) will absagen. Der Verein muss ihn abstellen (FIFA, Reglement bezüglich Status und Transfer von Spielern, Anhang 1, Art. 1). Ein getauschtes Trikot kommt ins Vereinsheim oder in die Versteigerung (80 €).
- **Fans** (Stufe 3 bis 8): Choreografie (60 €), die geklaute Zaunfahne (neue für 80 €), Bengalo vor dem Sportgericht (50 € je Ligastufe). Ab der Regionalliga gibt es dafür schon die Profi-Ereignisse.
- Verworfen: ein eigener Fanbus – den gibt es schon als Folge der Fanclub-Gründung.
- Alle Beträge und Wirkungen sind Spielwerte.

### Tests
- `tests/teamevents.test.js` erweitert (Nationalteam nur mit Amt oder Nominierung, Fans nur in ihren Ligen).

## 2026-11-14-3 – Neue Ereignisse für Zweite Mannschaft und Frauenteam

### Neu
- **Lücken gefüllt** (ROADMAP 11.18 Punkt 8): Gezählt nach der Bedingung der ziehbaren Ereignisse gab es für die Zweite Mannschaft keines und für das Frauenteam nur die Gründung.
- **Zweite Mannschaft** (ab drei Spieltagen): Empfehlung für die Erste (ein Spieler mit mindestens drei Einsätzen in der Zweiten), Personalnot am Sonntag (A-Jugend, Alte Herren oder Absage für 50 €), fester Trainingsabend (Hauptplatz, Flutlicht am Nebenplatz für 120 € oder nein).
- **Frauenteam** (mit Kader und Liga): Sponsor nur für die Frauen (150 € plus 50 € je Liga), Streit um die Platzzeit (bessere Zeit: die drei Schwächsten legen zu; nein: die Beste trainiert lustlos), Einladung zur Verbandsauswahl (Eintrag in die Chronik).
- Alle Beträge und Wirkungen sind Spielwerte.

### Tests
- Neu: `tests/teamevents.test.js` (nur mit Mannschaft, jede Antwort läuft, alle ziehbar).

## 2026-11-14-2 – Freistoßregeln je Platz und Freistoß-Varianten

### Neu
- **Abstand bei Freistoß und Ecke je Platz** (vom Nutzer gewünscht): Großfeld 9,15 m (IFAB Regel 13), 9er-Feld 6 m (SWFV, Spielformen D-Jugend 2024), 7er-Feld und Kleinfeld 5 m (Berliner FV, Kleinfeld Erwachsene), Halle 5 m (Futsal-Regeln). Hobbyplätze ohne Schiri: wie bisher 3,5 m (Spielwert).
- **Mauer:** steht im Regelabstand, auf dem Großfeld bis 30 m vor dem Tor, sonst entsprechend kürzer, mindestens 17 m (Spielwert). Ab drei Mann in der Mauer halten Angreifer 1 m Abstand (IFAB Regel 13).
- **Freistoß-Varianten der KI**, wenn eine Mauer steht: zentral in Schussweite 65 % direkt, seitlich 15 %; sonst 20 % kurz ablegen, der Rest Flanke (Spielwerte).
  - Der direkte Schuss geht über die Mauer: Flugbahn über 2,5 m Höhe an der Mauer, auf der Torlinie 60–95 % der Torhöhe. Der Torwart sieht den Ball erst über der Mauer (hergeleitet).
  - Gemessen (`scripts/freekick-check.mjs`, 60 Spiele je Platz): Tor bis 8 s nach einem Freistoß in Schussweite vorher 6 % / 4 % / 5 % (7er / 9er / Großfeld), jetzt 9 % / 6 % / 8 %. Vorher Mauer auf dem Großfeld nie (nur bis 17 m), jetzt immer.
  - Direkte Freistöße: rund 3 % Tore, bei den Profis rund 6 % (The Analyst, Opta). Verworfen: Schuss in 2,1 m Höhe über die Mauer, die Mauer blockte dann die Hälfte.

### Tests
- Neu: `tests/freekick_rules.test.js` (Abstände, Mauerzone, 1-m-Regel, Varianten, Flugbahn über die Mauer).

## 2026-11-14-1 – Weiter Einwurf in den Strafraum

### Neu
- **Weiter Einwurf** (9er-Feld und Großfeld): Einwurf höchstens 22 m (Großfeld 33 m) vor der gegnerischen Grundlinie, Werfer mit Körperwert ab 0,5, Ziel an der seitlichen Kante des Fünfmeterraums in Reichweite (18 m + 20 m · Körper). Dann in 60 % der Fälle weit statt kurz.
  - Drei Mitspieler laufen ein (Fünfmeterraum, langer Pfosten, Elfmeterpunkt), der Werfer wartet bis zu 2,6 s, bis einer am Ziel ist. Die Abwehr stellt sich torseitig in diese Zonen.
  - Der Wurf streut doppelt so stark wie eine Ecke, Höchsttempo 19 m/s.
  - Gemessen (`scripts/longthrow-check.mjs`, 200 Spiele): 0,88 weite Einwürfe je Spiel auf dem 9er-Feld, 0,20 auf dem Großfeld. Tor bis 8 s danach in 6,9 % bzw. 10,3 % (nur 39 Würfe), Ecken 7–9 %. Tore je Spiel 2,17 statt 2,11 bzw. 1,68 statt 1,86 (im Rahmen des Zufalls).
  - Zum Vergleich: Premier League 2025/26 rund 3 weite Einwürfe (ab 20 m) je Spiel, ein Tor aus 49 (The Analyst); bester Abwurfwinkel rund 30° (Linthorne & Everett 2006).
  - Verworfen: ohne Deckung und mit Eckenstreuung fiel nach rund 15 % der weiten Einwürfe ein Tor.
- Alle Schwellen, Chancen und Reichweiten sind Spielwerte.

### Tests
- `tests/throwin_offer.test.js`: Geplante weite Einwürfe zählen nicht als „Werfer allein“, die Schwelle bleibt. Dort laufen die Mitspieler gewollt in den Strafraum.

## 2026-11-13-8 – Angreifer laufen bei Ecken ein

### Geändert
- **Ecken:** Die Angreifer warten 3 m (Großfeld 4,5 m) vor ihrer Zone und sprinten mit dem Schuss hinein, bis zum ersten Kontakt. Die Deckung steht torseitig in der Zone. Die hohe Ecke zielt auf die Zone statt auf den wartenden Spieler.
  - Gemessen: erster Kontakt durch einen Angreifer 40–47 % (vorher 43–48 %; Profis: 52,6 %, Copa América 2021). Tore nach Ecken Großfeld 9,3 % statt 8,6 % (je rund 810 Ecken), Rasenplatz 8,7 % statt 10,4 %, Sportplatz 6,8 % statt 8,6 %.
  - Tore je Spiel auf dem 7er-Feld: 2,97 statt 2,94 (je 320 Spiele).
  - Verworfen: ein fester Einlauf von 1,4 s. Er hielt die Angreifer zu lange im Strafraum; Tore nach Ecken stiegen auf 11,6 %, fast alle aus Abprallern.
- **Test:** `tests/wing.test.js` spielt auf dem 7er-Feld 48 statt 16 Spiele, die Torschwelle bleibt (mit dem Nutzer abgestimmt). Mit 16 Spielen kippte sie bei jeder Änderung an der Simulation.
- Golden-Vergleichswerte neu erzeugt (gewollte Änderung der Simulation).

## 2026-11-13-7 – Stadionsprecher, Kreisblatt und Zurufe mit Abwechslung

### Geändert
- **Stadionsprecher:** Gästetor, Eigentor, Wechsel, Halbzeit, Endstand und Zuschauerzahl mit je drei Fassungen (eigener Zufall des Sprechers, das Spiel bleibt gleich).
- **Kreisblatt:** Schlagzeilen nach Nullnummer, Remis, knappem Sieg und hohem Sieg mit je drei Fassungen, gewählt über Startwert und Ergebnis.
- **Zurufe:** Jeder Zuruf hat vier Fassungen in der Sprechblase des Trainers; die Knopfbeschriftung bleibt.
- Die Tipps von der Bank habe ich nicht verändert: Sie sind schon nach der Spiellage formuliert.

## 2026-11-13-6 – Mehr Abwechslung an der Linie und in der Kneipe

### Neu
- **Flutlicht fällt aus** (Schwarzes Brett, nur mit Flutlicht, einmal je Saison ab dem 3. Spieltag): Elektriker rufen (150 €), einen aus der Mannschaft ranlassen oder im Halbdunkel weitertrainieren (Stimmung −0,04).
  - Ist ein Elektriker im Kader, repariert er umsonst (Stimmung +0,03). Sonst klappt es in 40 % der Fälle, sonst kommt der Notdienst (220 €).
  - Alle Beträge, Chancen und Wirkungen sind Spielwerte.

### Geändert
- **Seitenlinie (Liveticker):** Anpfiff, Halbzeit und Gegentor mit drei bis vier Fassungen je Frage und Antwortsatz; die Halbzeitfrage unterscheidet Führung, Rückstand und Gleichstand. Gewählt wird ohne den Spielzufall – kein Spielverlauf ändert sich.
- **Kneipe:** Runde, Gespräche (Zuhören, Aufbauen, Klartext), Bierdeckel-Taktik und der Wirt ohne Neuigkeiten mit je drei bis vier Fassungen. Die Wirkungen bleiben gleich.

## 2026-11-13-5 – Gesten bei Ecke und Einwurf

### Neu
- **Ecke:** Der Schütze hebt den Arm, in der letzten guten Sekunde der Pause und kurz in den Anlauf hinein. Gemessen: 1,1 von 1,3 Sekunden.
- **Einwurf:** Bis zu zwei Mitspieler im Umkreis von 22 m winken nach dem Ball. Gemessen: im Schnitt 1,7 von 2,1 Sekunden, die der Ball beim Werfer liegt.
- Nur Darstellung; Zeiten und Abstände sind Spielwerte.

## 2026-11-13-4 – Feste Rückennummern

### Neu
- **Feste Rückennummern ab der Kreisklasse C** (vom Nutzer gewünscht): Jeder Spieler der eigenen Mannschaft behält seine Nummer, bis er geht oder du sie änderst.
  - Vergabe beim ersten Bedarf: Torwart 1, Abwehr 2–5, Mittelfeld 6, 8, 10, Angriff 9, 7, 11, danach die kleinste freie ab 12 (Spielwert nach der klassischen Nummerierung).
  - Anzeige auf der Spielerkarte und im 3D-Spiel auf dem Trikot. Gegner tragen weiter die Nummer nach Aufstellung.
  - Ändern im Spielerprofil (Übersicht); eine vergebene Nummer tauscht mit ihrem Träger.
- **Gesperrte Nummern:** vierte Ehrung für Vereinslegenden. Die Sperre läuft nach 10 Saisons von selbst ab und lässt sich im Museum ab 3 Saisons von Hand aufheben (beides Spielwerte).

### Geändert
- Prüfskript: Grenze der Dreiecke auf dem Ascheplatz von 25 000 auf 26 000 angehoben (vom Nutzer freigegeben; Platzwart und Linienrichter, gemessen 25 260).

## 2026-11-13-3 – Vereinslegenden, Abschied und Leben am Platz

### Neu
- **Vereinslegenden:** Wer nach mindestens 100 Spielen oder 50 Toren für den Verein aufhört, wird zur Legende.
  - Der Vorstand fragt nach dem Abschied: Abschiedsspiel (Einnahme 40 € je Ligastufe, Stimmung +0,05), Trikot im Vereinsheim (Stimmung +0,03) oder Blumenstrauß.
  - Legenden stehen im Museum unter „Vereinslegenden“ und kommen in späteren Saisons einmal je Saison zum Training.
- **Am Platz:** Platzwart mit Kreidewagen und Linienrichter aus dem Verein an der Gegengerade (Ascheplatz, Rasenplatz, Sportplatz; nicht auf dem Großfeld). Einfache stehende Figuren, ohne Wirkung aufs Spiel.

### Geändert
- **Trainerabschied:** Die Ära eines abtretenden Trainers merkt sich Aufstiege, Abstiege und die beste Platzierung; sie stehen in der Chronik und in der Trainerliste.
- **Trainer-Rivale:** eigener Speicherplatz im Spielstand. In der noch nicht ausgelieferten Fassung teilte er sich einen Platz mit den Angstgegnern.

## 2026-11-13-2 – Trainer-Rivale

### Neu
- **Trainer-Rivale:** höchstens ein gegnerischer Trainer mit Namen und Bilanz gegen dich.
  - Er entsteht aus einer Niederlage mit drei oder mehr Toren Abstand oder aus zwei Niederlagen gegen denselben Verein in einer Saison.
  - Bist du in einer anderen Liga, übernimmt er mit 50 % Chance je Sommerpause einen Verein dort.
  - Ein Sieg gegen ihn hebt die Stimmung um 0,04, eine Niederlage drückt sie um 0,03.
  - Zwei Ereignisse: die Stichelei in der Zeitung vor dem Duell (einmal je Saison) und der Handschlag danach.
  - Anzeige unter Verein bei den Rivalen, dazu eine Nachricht in der Mannschaftsgruppe in der Woche des Duells.
- Alle Schwellen, Chancen und Wirkungen sind Spielwerte.

## 2026-11-13-1 – Pressekonferenz

### Neu
- **Pressekonferenz ab der Regionalliga** (vier neue Ereignisse):
  - Vor dem Spitzenspiel (du und der Gegner unter den ersten vier, frühestens ab dem 4. Spieltag, einmal je Halbserie): große Ansage, Understatement oder nichts sagen.
  - Eine Woche nach der großen Ansage wird nachgefragt. Nach einem Sieg steigen Stimmung und Rückhalt im Vorstand, nach Remis oder Niederlage kostet es Rückhalt oder Stimmung, je nachdem, ob du dazu stehst.
  - Nach drei Siegen in Folge (einmal je Saison): die Frage nach dem Saisonziel.
  - Bei einem unzufriedenen Spieler (einmal je Saison): die Personalfrage.
- Alle Wirkungen sind Spielwerte in der Größe der übrigen Ereignisse (Stimmung ±0,02 bis 0,05, Rückhalt ±1 bis 2).

## 2026-11-12-3 – Einwürfe und weniger Elfmeter nach Ecken

### Geändert
- **Einwürfe:** Zwei Mitspieler bieten sich an, einer kurz im Feld und einer die Linie entlang. Der Werfer wartet bis zu 2,6 Sekunden, bis einer frei in Wurfweite steht.
  - Gemessen (40 Spiele je Platz): Zuerst am Ball ist ein Mitspieler in 81 / 85 / 92 % der Einwürfe auf 7er-Feld / 9er-Feld / Großfeld, vorher 75 / 50 / 38 %.
  - Ohne freien Mitspieler in Wurfweite stand der Werfer vorher in 55 / 77 / 88 % der Fälle, jetzt in 2 / 4 / 1 %.
- **Elfmeter:** Beim Kopfballduell im Strafraum wurde viel zu oft gepfiffen, vor allem nach Ecken.
  - Elfmeter je Spiel: 0,54 / 0,70 / 0,34 → 0,36 / 0,28 / 0,23 (100 Spiele je Platz). Zum Vergleich: Bundesliga 0,30 in der Saison 2018/19 und 0,19 in 2024/25.
  - Tore nach Ecken: 10,4 / 12,0 / 10,3 % → 8,5 / 6,6 / 8,3 %.
  - Folge: rund 0,2 Tore je Spiel weniger (300 Spiele: Großfeld 1,74 → 1,57, 9er-Feld 2,30 → 2,07).

## 2026-11-12-2 – Schwierigkeitsgrad und leichterer Einstieg

### Neu
- **Schwierigkeitsgrad:** entspannt, normal oder hart. Wahl beim Anlegen des Trainers, jederzeit umstellbar unter Verein → Du. Alte Spielstände laufen auf „normal“.
  - Vorstand: Der Erfolgsdruck der Liga zählt mit dem Faktor 0,7 / 1 / 1,3.
  - Sponsorengeld je Spieltag: Faktor 1,15 / 1 / 0,85.
  - Familie: siehe unten.
  - Alle Werte sind Spielwerte.

### Geändert
- **Familie im Profifußball:** Gemessen fiel die Geduld der Familie nie unter 65, eine Beziehungskrise kam nie vor. Jetzt auf „normal“: Ab der Regionalliga kostet der Alltag in jeder zweiten Woche einen Punkt Geduld, und die Krise kommt schon unter 45 statt unter 35. Auf „hart“: ein Punkt je Woche, Krise unter 60. Auf „entspannt“ bleibt es wie vorher.
- **Einstieg:**
  - Kasse: Die Ausrüster-Angebote sind eingeklappt (die Seite war in der ersten Woche über fünf Bildschirme lang).
  - Privat: Je Bereich wird nur noch die nächste Stufe angeboten, eine hoch und eine runter.
  - Die Überschrift der Gründungsversammlung war im Hochformat abgeschnitten.

### Behoben
- **Stadionsprecher:** Eine Durchsage konnte bei langsamem Bild verloren gehen, weil gerade eine wichtigere Einblendung stand. Sie wartet jetzt und kommt danach.

## 2026-11-12-1 – Sicherung der Spielstände

### Neu
- **Automatische Sicherung:** Jeder Speicherplatz bekommt eine Sicherung vom Ende der letzten Saison. Unter „Spielstände“ steht sie auf der Karte des Platzes; „Dorthin zurück“ holt sie nach einer Nachfrage zurück.
  - Eine Sicherung je Platz, weil der Speicher des Browsers knapp ist. Ist er voll, geht der Spielstand vor und die Sicherung fällt weg.
  - Liegt ein anderer Spielstand im Platz (neue Karriere, Import), wird die alte Sicherung verworfen.

### Geändert
- **Trainertyp „Sparfuchs“:** erst ab 20 000 € auf dem privaten Konto (Spielwert). Gemessen galt vorher fast jeder als Sparfuchs, der sich in den unteren Ligen noch nichts leisten konnte.

### Intern
- Messung über lange Karrieren (`scripts/balance-audit.mjs`) und Ereignis-Zählung über alle Ligen (`scripts/events-count.mjs`); Ergebnisse in `ROADMAP.md` 11.18.

## 2026-11-11-3 – Stadionsprecher: Halbzeit und Endstand

### Behoben
- **Stadionsprecher:** Die Durchsagen zum Halbzeitstand und zum Endstand waren nie zu sehen. Die Halbzeit-Durchsage ging unter der großen Halbzeit-Einblendung verloren, den Endstand verdeckte sofort der Spielbericht. Jetzt kommt die Halbzeit-Durchsage nach der Einblendung, und der Spielbericht erscheint bei Spielen mit Sprecher gut drei Sekunden später.

### Intern
- Feste Browser-Tests für Stadionsprecher und Supercup.
- Schneller Prüflauf für die laufende Arbeit (`npm run check:fast`).
- Roadmap geteilt: `ROADMAP.md` enthält nur noch die offenen Punkte, alles Erledigte steht in `docs/ROADMAP-ARCHIV.md`.

## 2026-11-11-2 – Gehalt verhandeln und Umzug

### Neu
- **Gehalt verhandeln:** Wo der Verein zahlt (ab der Bezirksliga), kommt einmal je Saison das Vertragsgespräch mit dem Vorstand.
  - Deutlich mehr fordern (+20 %), maßvoll mehr fordern (+10 %), alles lassen oder dem Verein zuliebe verzichten (−10 %).
  - Die Aussicht steigt mit dem Vertrauen des Vorstands (10 bis 90 %). Eine Abfuhr kostet Vertrauen, ein Verzicht bringt Vertrauen und Stimmung.
  - Das Ergebnis ist ein Faktor auf das übliche Gehalt der Liga, zwischen 70 und 150 %. Er steht unter Verein → Ich → „Privat“.
  - Ein Verein, der im Sommer um dich wirbt, zahlt 10 % mehr. Nach einer Entlassung beginnt man beim Üblichen.
- **Umzug bei Vereinswechsel:** Ab der Regionalliga ist der neue Verein immer zu weit weg, ab der Verbandsliga bei einem Wechsel über Ligagrenzen. Darunter bleibt man in der Gegend.
  - Zunächst pendelst du: Zweitwohnung für 6000 € je Saison, dazu zehrt es an Kraft und an der Geduld der Familie.
  - Umziehen kostet 3000 € plus 5 % vom Wert des eigenen Zuhauses. Partnerin oder Partner und jedes Schulkind tragen den Umzug nicht ohne Murren mit.
  - Die Frage kommt als Ereignis; umziehen geht auch später unter „Privat“.
- Alle Zahlen sind Spielwerte.

## 2026-11-11-1 – Privatleben des Trainers

### Neu
- **Eigenes Geld:** Der Trainer hat ein privates Konto, getrennt von der Vereinskasse. Je Spieltag kommt ein gleicher Teil des Saison-Einkommens dazu.
  - Bis zur Oberliga bleiben 3000 € je Saison vom eigenen Beruf übrig (hergeleitet).
  - Vom Verein: Bezirksliga 3000 € (Übungsleiterfreibetrag), Landes-, Verbands- und Oberliga 4800 / 7200 / 12 000 € (Spielwerte).
  - Profiligen: Regionalliga 35 000 € (schwache Quelle), 3. Liga 150 000 € und 2. Liga 400 000 € (Spielwerte), 1. Liga 1,4 Mio. € (aus Presse-Schätzungen 2025/26).
  - Die Vereinskasse wird dafür nicht zusätzlich belastet: Das Gehalt steckt in den laufenden Kosten des Spielbetriebs.
- **Ausgeben** unter Verein → Ich → „Privat“:
  - Wohnen, Auto und Kleidung in je fünf Stufen, mit Unterhalt je Saison. Beim Wechsel gibt es einen Teil des alten Preises zurück.
  - Luxus: Uhr, Motorboot, Ferienhaus, dazu einmal je Saison eine Fernreise mit der Familie.
  - Spenden an die Vereinskasse.
  - Alle Preise sind Spielwerte.
- **Wirkung:**
  - Ein Zuhause entspannt die Familie, ein Auto spart Kraft.
  - Das Auftreten wird mit dem Üblichen der Liga verglichen. Passt es im Profifußball, stärkt das Stellung und Ruf. Zu dick aufgetragen im Amateurverein drückt die Stimmung in der Kabine. Zu schlicht im Profifußball kostet Vertrauen beim Vorstand.
  - **Trainertyp:** ergibt sich aus dem Verhalten – bodenständig, Sparfuchs, Lebemann, Geschäftsmann, Familienmensch oder Wohltäter – und wirkt einmal je Saison.
- **Familienereignisse:** jemanden kennenlernen (Frau oder Mann), zusammenziehen, heiraten (klein oder groß), Kinder, Einschulung, Pubertät, Beziehungskrise, Trennung und Scheidung, Pflege der Mutter, Trauerfall.
  - Entscheidungen wirken auf Geduld der Familie, Energie, Konto und Stimmung.
  - Trennung und Trauerfall lassen sich auf der Seite „Privat“ abschalten.
  - Partnerin oder Partner ist dort jederzeit umstellbar.
- Gilt für selbst angelegte Trainer. Sehr alte Spielstände ohne eigenen Trainer bleiben, wie sie sind.

### Behoben
- **Neutraler Spielort:** Endspiel im Europapokal und Supercup wurden wie ein Heimspiel abgerechnet (Theke, Eintritt, Schiri, Platzmiete). Jetzt nicht mehr.
- **Musik:** Nach einer Pause im Hintergrund holte das Vereinsheim-Thema alle verpassten Takte auf einmal nach.

## 2026-11-09-8 – Stadionsprecher, Musik und mehr

### Neu
- **Stadionsprecher:** Ab 60 Zuschauern gibt es eine Lautsprecheranlage, nicht auf Parkplatz, Park und Hinterhof (Spielwert). Bei jeder Durchsage ertönt erst ein Gong, dann erscheint der Text. Durchgesagt werden:
  - Begrüßung vor dem Anpfiff
  - Heimtore: Der Sprecher ruft den Vornamen, die Fans antworten mit dem Nachnamen, dann kommt der neue Spielstand
  - Tore der Gäste
  - Wechsel
  - Zuschauerzahl nach gut zwei Dritteln der Spielzeit
  - Halbzeit- und Endstand
  - Einstellungen → Ton: „Durchsage", „Mit Stimme" (Sprachausgabe des Geräts, wo vorhanden) oder „Aus".
- **Musik:** Selbst komponiert und komplett im Spiel erzeugt.
  - Ruhiges Thema im Vereinsheim und im Menü.
  - Kurze Fanfare zum Einlaufen, wo es einen Stadionsprecher gibt.
  - Leise unter allem anderen, unter Einstellungen → Ton abschaltbar.

### Verbessert
- **Regen:** Die weißen Glanzpunkte auf dem nassen Boden standen still und sahen aus wie eingefrorene Tropfen. Jetzt funkeln sie bei Regen kurz auf und verlöschen wieder, wie aufschlagende Tropfen. Hört der Regen auf, bleibt ein ruhiger, schwächerer Glanz.
- **Wechseln per Ziehen und Ablegen:** Ziehe in der Wechseltafel einen Spieler von der Bank auf den, der raus soll (oder umgekehrt). Das Ziel leuchtet grün, beim Loslassen ist der Wechsel eingeplant.
  - Am Handy: Karte kurz halten, dann ziehen. Sonst scrollt die Liste wie gewohnt, am Rand scrollt sie beim Ziehen mit.
  - Antippen und Tastatur gehen weiter.
- **Aufstellung bei Turnieren:** Vor Hallen- und anderen Turnierspielen ließ sich nicht wirklich aufstellen. Die Absagen wurden erst bei jedem Spiel neu ausgelost und haben die eigene Aufstellung umgeworfen.
  - Jetzt steht beim Turnierstart fest, wer fehlt (Erkältung, Urlaub), und zwar für das ganze Turnier. Wer sich im Turnier verletzt, fehlt ab dann.
  - Deine Aufstellung läuft genau so auf.
  - Die Turnierkarte zeigt, wer nicht dabei ist, und hat den Knopf „Aufstellung ändern“. Aus der Aufstellung geht es mit „Zurück zum Turnier“ direkt wieder zum Spiel.

## 2026-11-09-7 – Preisprotest und Spiel der Europapokalsieger

### Neu
- **Preisprotest der Fans:** Ab einem Eintrittspreis von 150 % des Ligapreises kann es bei jedem Heimspiel Protest geben (20 % Chance bei 150 %, bis 50 % bei 200 %, danach mindestens drei Heimspiele Ruhe).
  - Spruchband „Fußball muss bezahlbar sein", Auszug in der Halbzeit, 10 % weniger zahlende Zuschauer, Stimmung im Verein sinkt.
  - Dauerkarten-Inhaber kommen trotzdem.
  - Vorbild: der Auszug in Liverpool in der 77. Minute gegen 77-Pfund-Karten (Februar 2016) und die Kampagne „Kein Zwanni". Alle Werte sind Spielwerte.
  - Im Vereinsheim steht bei den Eintrittspreisen ein Hinweis.
- **Spiel der Europapokalsieger zum Saisonstart:** Wer den obersten oder den zweiten Europapokal gewinnt, trifft in der ersten Woche der neuen Saison am Mittwochabend auf den Sieger des anderen Wettbewerbs.
  - Ein Spiel im neutralen Stadion, spielbar in 3D. Bei Unentschieden geht es direkt ins Elfmeterschießen, wie in echt 2025.
  - Prämien laut UEFA-Rundschreiben 32/2025: 4 Mio. € für jeden Teilnehmer, 1 Mio. € zusätzlich für den Sieger.
  - Der Titel kommt in die Vitrine. Wer das Spiel verpasst, bekommt das Ergebnis ohne eigene Mannschaft gewertet.

## 2026-11-09-6 – Vereinsgelände in 3D und mehr

### Neu
- **Vereinsgelände in 3D:** Die gebauten Ausbauten stehen auf dem eigenen Rasenplatz neben dem Spielfeld, je Bereich die höchste Stufe:
  - Am linken Platzende: Trainingsplatz (Linien, zwei Tore), Athletikecke mit Hürden, Trainingshalle, Trainingszentrum.
  - Hinter dem Vereinsheim:
    - Funktionsgebäude (Kraftraum, Regeneration, Videoraum), mit jeder Stufe ein Stockwerk mehr
    - Medizin mit rotem Kreuz
    - Geschäftsstelle mit Schild
    - Jugendhaus, Internat und Nachwuchsleistungszentrum
  - Rechts: Parkplatz mit Autos, Fanshop in Vereinsfarbe, Vorplatz mit Fahnen und Shuttlebus.
  - Wo ein Gebäude steht, verschwinden die Bäume.
  - Voll ausgebaut sind es 12 Draw Calls mehr (122 statt 110), im Grafik-Budget gemessen.
- **Spiel um Platz 3** bei Weltmeisterschaft, Süd- und Afrikameisterschaft wie in echt; die Europameisterschaft hat keins. Eigene Spieler bekommen dafür einen eigenen Marktwert-Schub (Platz 3 etwas mehr als Platz 4, Spielwert).
- **Gegner-Check vor Pokalspielen:** derselbe Bericht wie vor dem Ligaspiel, auf der Pokalkarte.
- **Taktik umschalten bei Unter- oder Überzahl:** neue Bedingungen „in Unterzahl“ und „in Überzahl“ nach Platzverweisen, dazu „ab Anpfiff“ als Startzeit.

### Gestrichen
- **Nebel als Sichtweite der KI:** Bei so dichtem Nebel würde das Spiel ohnehin nicht stattfinden (Nutzerentscheid).

## 2026-11-09-5 – Nationaltrainer nachgebessert

### Behoben
- **Doppelte Namen:** In der Kaderliste des Nationalteams kamen erfundene Namen doppelt vor (z. B. zweimal derselbe Stürmer). Jetzt ist jeder Name im Kader eindeutig.

### Geprüft
- Neue Browser-Prüfung „Nationaltrainer“: Anfrage annehmen, Kader ändern (Liste bleibt offen), Länderspielpause mit „du coachst …“, Spiel an der Seitenlinie mit Trainermodus, Halbzeit und bis zu fünf Wechseln, Bilanz danach.

## 2026-11-09-4 – Nationaltrainer im Nebenamt

### Neu
- **Anfragen nach Ruf:** Zum Saisonstart kann ein Verband anfragen, sobald dein Verein in einer Profiliga spielt. Der Ruf ergibt sich aus Liga, Meistertiteln, Europapokal und Jahren im Amt. Kleine Länder fragen früh an, die großen erst mit sehr gutem Ruf; alle 126 Länder des Spiels sind möglich. Du kannst annehmen, ablehnen oder das Amt jederzeit niederlegen.
- **Nur im Nebenamt:** Der Verein bleibt deiner (Nutzerentscheid). Das Land spielt in den Länderspielpausen und bei den Turnieren.
- **Kader aus allen Spielern des Landes:** deine eigenen Vereinsspieler mit dieser Nationalität (★) und erfundene Kandidaten, die je Saison neu nachrücken. Du wählst 26 aus, ohne Auswahl stellt der Co-Trainer die Besten auf. Eigene Spieler im Kader gelten als nominiert.
- **An der Seitenlinie:** Qualifikation, Nationenliga und Turnierspiele des eigenen Landes stehen als Karte im Vereinsheim. „An die Seitenlinie“ startet das 3D-Spiel mit Taktik, Zurufen und Wechseln wie im Verein, oder du nimmst nur das Ergebnis. Im Länderspiel sind bis zu fünf Wechsel erlaubt, ohne Rückwechsel (IFAB-Regel 3).
- **Bilanz:** Siege, Remis und Niederlagen des eigenen Landes werden gezählt und fließen etwas in den Ruf ein.

### Spielwerte
- Ruf, Schwellen je Stärkestufe (Stufe 1 ab 85, Stufe 5 ab 30) und die Wahrscheinlichkeit einer Anfrage (50 % je Saison) sind nicht belegt.
- Die Kandidaten sind erfunden: je Land 46 auf dem Niveau des Landes, dahinter etwas schwächer.
- Kein Gehalt: Für Nationaltrainer im Nebenamt gibt es keine belegten Zahlen.

## 2026-11-09-3 – Ausscheidungen für die interkontinentalen Play-offs

### Neu
- **Wie in der Qualifikation zur WM 2026:** Bisher schickte jeder Verband einfach seinen Nächstbesten. Jetzt gilt:
  - **Asien:** Die sechs Besten fahren direkt. Die nächsten sechs spielen eine vierte Runde in zwei Dreiergruppen, jeder einmal gegen jeden. Die Gruppensieger fahren hin, die Zweiten spielen mit Hin- und Rückspiel um den Play-off-Platz.
  - **Afrika:** Die neun Gruppensieger fahren hin, die vier besten Gruppenzweiten spielen Halbfinale und Finale (je ein Spiel) um den Play-off-Platz.
  - **Ozeanien:** Die vier Besten spielen Halbfinale und Finale. Der Sieger fährt hin, der Verlierer des Finals geht in die Play-offs.
  - **Nord- und Mittelamerika:** Qualifikation in drei Gruppen wie in echt; 2026 gingen die zwei besten Gruppenzweiten in die Play-offs.
  - **Südamerika:** wie bisher, der Siebte.

### Spielwerte
- Im Spiel hat Asien vier Gruppen statt drei. Direkt fahren deshalb die sechs Besten der Rangliste (alle Gruppensieger, dann die besten Zweiten). Die vierte Runde wird nach der Rangliste gesetzt, in echt nach Lostöpfen.
- Ohne Gastgeber aus Nord- und Mittelamerika (WM 2030) hat der Verband sechs feste Plätze. Dann gehen die nächsten zwei der Rangliste in die Play-offs.
- Die Ausscheidungen werden im Schnellmodell gerechnet, ohne Karte im Vereinsheim, mit festem Ergebnis.

## 2026-11-09-2 – Qualifikation über zwei Saisons

### Neu
- **Wie der echte Kalender der EM-Qualifikation 2028:** Spieltage 1–2 im März 2027, 3–4 im Juni 2027, 5–8 im September/Oktober, 9–10 im November 2027, Play-offs im März 2028. Im Spiel beginnen die Gruppen der europäischen Qualifikation (Europameisterschaft und Weltmeisterschaft) im März der Saison davor. Der Juni liegt nach der Saison und wird beim Saisonende gerechnet, der Rest läuft in den Länderspielpausen der Turniersaison.
- **März nur ohne Viertelfinalisten:** Wie in echt spielen im März nur die Gruppen ohne Viertelfinalisten der Nationenliga; diese Gruppen beginnen im Juni (echt: Vierergruppen, die anderen Fünfergruppen).
- **Eigene Spieler:** Ein Qualifikationsspiel im März der Saison davor steht als Karte im Vereinsheim, mit Gruppentabelle.

### Spielwerte
- Das Spiel hat Dreier- und Vierergruppen statt Vierer- und Fünfergruppen. Deshalb entscheidet nicht die Gruppengröße über den Start im März, sondern ob ein Viertelfinalist in der Gruppe ist.
- Weltmeisterschaft, Europa: derselbe Ablauf. Das Format ab 2028 ist noch nicht veröffentlicht.
- Die übrigen Verbände und alte Spielstände bleiben bei einer Saison.

## 2026-11-09-1 – Trikotvorlagen aus der Trikotgeschichte

### Neu
- **17 neue Vorlagen** nach der Trikotgeschichte, die du geschickt hast (39 Trikots von 1988 bis 2027). Nah am Original und frei einfärbbar, ohne Wappen, Sponsoren oder Herstellerzeichen. Motive, die es schon gab (Flügel, Zacken, Längs- und Nadelstreifen, Brustring, Mittelstreifen, Seitenbahnen, Halbton, Ton-Karo, Ton-Pixel, feine Ringel), sind nicht doppelt dabei.
  - **1-farbig (Ton in Ton):** Ton-Quadrate, Ton-Scherben.
  - **2-farbig:** Schulternaht, Schulterdreieck, Raglanpasse, Passe mit Brustband, Seitenbalken, Westennaht, Passe mit Linien.
  - **3-farbig:** Bogenseiten (Seitenteil mit Kante), Schulterbalken.
  - **Retro (mit Vorbild im Editor):** Pinselschultern, Winkelbalken, Verlaufsringel, Punktverlauf, Fächersaum, Schulterband.
- **Symmetrie wie im Vorbild:** Wo das Original nicht spiegelgleich ist, ist es die Vorlage auch nicht: Winkelbalken (links Schrägbalken, rechts zwei senkrechte Balken wie 2014/15), Pinselschultern (links dichter), Ton-Quadrate und Ton-Scherben verstreut.
- **Nachgebessert (Vorlagen vom 8. November):** Pinselstriche und Sägezahn mit Pinsel wieder schräg wie im Bogen, Würfelraster wieder mit vier Spalten in drei Farben wie im Bogen, die Allover-Muster Zickzack, Welle, Keile, Linienbruch und Konfetti wieder ohne Spiegelung. Spiegelgleich bleiben Flügel, Sternschultern und die Raster ohne Vorbild (Farbverlauf, Schattenverlauf, Halbton, Ton-Pixel).

## 2026-11-08-9 – Abstellungsgebühren und neue Trikotvorlagen

### Neu
- **Trikotvorlagen aus deinen Bögen:** Aus den 200 Trikots der beiden Bögen sind 23 neue Vorlagen entstanden, alle frei einfärbbar. Umfärbungen und Muster, die es schon gab (Uni, Ringel, Halb/halb, Schärpe, Karo, Brustring, Schulterpasse), sind nicht doppelt dabei.
  - **1-farbig (Ton in Ton):** Ton-Zickzack, Ton-Rauten, Ton-Sägezahn, Ton-Stern.
  - **2-farbig:** Seitenrahmen, Feine Ringel.
  - **3-farbig:** Blockkaro, Dreifarb-Ringel, Viertel dreifarbig, Doppelschärpe, Doppel-V.
  - **4-farbig (neu, mit vierter Farbe):** Vierfarb-Ringel, Würfelraster, Sägezahn mit Winkel.
  - **Retro:** Sägezahn, Sägezahn zweiseitig, Sägezahn mit Passe, Sägezahn mit Pinsel, Zickzack-Ringel, Rauten, Harlekin, Pinselstriche, Stern.
- **Editor:** neue Gruppe „4-farbig“ und eine vierte Farbreihe, sobald eine Vorlage sie braucht. Sind Haupt- und zweite Farbe gleich (beim Start beides Weiß), zeigen die Musterkacheln das Muster jetzt im Kontrast statt einer leeren Fläche.
- **Mehr Farben:** 29 statt 14 – dazu Farben aus deinen Bögen (Beige, Rosa, Petrol, Türkis, Hellgrün, Weinrot, Gold, Silber, Dunkelgrau) und Neon (Gelb, Grün, Orange, Pink, Cyan, Violett).
- **Spiegelgleich:** Muster mit Raster oder Zufallsverteilung (Farbverlauf, Halbton, Konfetti, Linienbruch, Sternschultern, Flügel, Zickzack, Welle, Keile und die neuen) sind jetzt spiegelgleich zur Mitte. Absichtlich ungleich bleiben Halb/halb, Viertel, Schärpen, Diagonalen, Trikolore, Regenbogen, Blockkaro, Blitz und Krakel.
- **Länderspielpausen:** Für jeden abgestellten Spieler zahlt der Europäische Verband 3659 € je Spiel (Qualifikation und Nationenliga, fester Satz des Zyklus 2020–24). Für die WM-Qualifikation zahlt der Weltverband zusätzlich 2362 je Spieler und Spiel (erstmals für 2026, in US-Dollar angegeben, im Spiel als Euro). Die Summe steht in der Kasse und in der Nachricht zur Länderspielpause.
- **Europameisterschaft:** Entschädigung je Spieler und Tag nach der Kategorie des Vereins wie bei der EM 2024 (für 2028 gleich angekündigt): 10 187 € in der 1. Liga, 3395 € ab der 3. Profiliga.
- **Weltmeisterschaft:** bleibt bei 5000 je Spieler und Tag (Richtwert für 2026, als Euro).

### Spielwerte
- Den Satz der mittleren Kategorie hat der Verband nicht veröffentlicht; die 2. Liga bekommt den Mittelwert von 6791 €.
- In der europäischen WM-Qualifikation zahlen beide Verbände, weil beide Programme diese Spiele abdecken.
- Gezählt werden alle Spiele des Landes im Fenster, für die der Spieler abgestellt ist, auch ein mögliches Play-off-Finale.
- Außerhalb Europas gibt es für Kontinentalmeisterschaften kein veröffentlichtes Programm, deshalb keine Zahlung.

## 2026-11-08-8 – Ligen der europäischen Nationalteams

### Neu
- **Nationenliga:** In den Saisons ohne europäische Qualifikation (zuerst 2026/27, wie in echt) spielen die 37 europäischen Länder des Spiels in drei Ligen mit Auf- und Abstieg. Vorbild ist die Nations League 2026/27: sechs Spieltage im September/Oktober und November mit Hin- und Rückspiel.
- **Liga A:** 16 Teams in vier Vierergruppen wie in echt. Gruppensieger und Zweite spielen im März das Viertelfinale mit Hin- und Rückspiel (der Gruppensieger im Rückspiel zu Hause), die vier Sieger im Sommer die Endrunde mit Halbfinale, Spiel um Platz 3 und Finale.
- **Auf- und Abstieg:** Die Gruppenletzten der Liga A steigen ab, die Gruppensieger der Liga B auf; die Dritten der Liga A spielen im März gegen die Zweiten der Liga B. Zwischen B und C tauschen die Gruppensieger und die schlechtesten Gruppenletzten die Plätze.
- **Folgen für die Qualifikation:** Wie in echt bekommen die bestplatzierten Gruppensieger, die sich nicht über ihre Gruppe qualifizieren, die Play-off-Plätze der nächsten Weltmeisterschaft bzw. Europameisterschaft, danach die Bestplatzierten der Gesamtrangliste. Die Gruppendritten sind dort nicht mehr dabei.
- **Eigene Spieler:** werden auch für die Nationenliga nominiert; ihre Spiele stehen in der Länderspielpause im Vereinsheim, mit Liga und Gruppe. Sieger und neue Ligen der eigenen Länder kommen zum Saisonstart als Nachricht.

### Spielwerte
- Das Spiel kennt 37 statt 54 europäische Länder: Liga B hat 12 Teams in Dreiergruppen, Liga C den Rest. Deshalb gibt es zwischen B und C kein Play-off.
- Die erste Ausgabe teilt die Ligen nach Stärke ein.
- Die Endrunde wird beim Saisonende gerechnet. Im Rückspiel geht es bei Gleichstand ohne Verlängerung direkt ins Elfmeterschießen.
- Die Reform ab 2028/29 (drei Ligen mit je 18 Teams) ist beschlossen, aber noch ohne Einzelheiten; das Spiel bleibt beim Format 2026/27.

## 2026-11-08-7 – Play-offs der Qualifikation

### Neu
- **Echte Play-offs:** Die Play-off-Plätze der Qualifikation gehen nicht mehr an die Nächstbesten der Rangliste, sie werden gespielt – im Format der echten Vorbilder.
- **Weltmeisterschaft, Europa (wie 2026):** Die Gruppensieger fahren direkt hin, die übrigen Plätze spielen je vier Teams in einem Pfad aus: Halbfinale und Finale in einem Spiel, die besser Gesetzten im Halbfinale zu Hause, Heimrecht im Finale gelost. Teilnehmer sind die Gruppenzweiten; die Plätze, die in echt über die Nations League vergeben werden, gehen an die besten Gruppendritten (die Nations League gibt es im Spiel nicht).
- **Europameisterschaft (wie 2028):** Gruppensieger und die acht besten Zweiten direkt, dann bis zu zwei reservierte Plätze für die bestplatzierten Gastgeber. Bleiben zwei oder drei Plätze, je Platz ein Pfad mit Halbfinale und Finale; bleiben vier, acht Teams in vier Duellen mit Hin- und Rückspiel (bei Gleichstand im Gesamtergebnis Elfmeterschießen).
- **Interkontinentale Play-offs (Weltmeisterschaft, wie 2026):** sechs Länder – je eins aus Asien, Afrika, Südamerika und Ozeanien, zwei aus Nord- und Mittelamerika – um zwei Plätze. Die zwei Stärksten stehen gesetzt im Finale, die anderen vier spielen die Halbfinals; alles in einem Spiel. Asien und Nord-/Mittelamerika haben dafür wie in echt je einen festen Platz weniger.
- **In der Länderspielpause im März:** Die Gruppen sind vorher fertig, die Halbfinals stehen nach der Auslosung als Karte im Vereinsheim, das Finale folgt nach den Halbfinals. Im Stadion gibt es Verlängerung und Elfmeterschießen.

## 2026-11-08-6 – Länderspielpausen

### Neu
- **Qualifikation über die Saison:** Die Qualifikation zu Weltmeisterschaft, Europameisterschaft und den übrigen Kontinentalmeisterschaften wird nicht mehr beim Turnierstart auf einen Schlag gerechnet, sondern in drei Länderspielpausen wie im Kalender des Weltverbands 2026–2030: Herbst (September/Oktober, bis zu vier Spiele), November und März (je zwei). Im Spiel liegen sie zwischen zwei Spieltagen – die Liga ruht, kein Ligaspiel fällt aus. Afrika- und Asienmeisterschaft im Winter nutzen nur die Pausen davor.
- **Gruppen mit Spielplan:** Hin- und Rückspiel, jeder einmal je Spieltag; Lostöpfe und Plätze wie bisher.
- **Eigene Spieler:** Wer nominiert ist (nur Profiligen), dessen Spiel steht als Karte im Vereinsheim – im Stadion ansehen, nur Ergebnis oder Rest vorspulen, dazu die Gruppentabelle. Kosten: etwas Müdigkeit (je Spiel wie im Turnier, höchstens 15 %) und das Verletzungsrisiko eines Ligaspiels je Einsatz. Nutzen: ein kleiner Marktwert-Schub am Saisonende (ein Viertel der Turnierwerte).
- **Gastgeber:** automatisch dabei, wo bekannt (Weltmeisterschaft 2030: alle sechs, 2034 Saudi-Arabien; Europameisterschaft 2028 mit zwei reservierten Plätzen für die Gastgeber wie in echt).
- Alte Spielstände mitten in der Saison spielen die laufende Qualifikation wie bisher beim Turnierstart; ab der nächsten Saison gibt es die Pausen.

## 2026-11-08-5 – Vereinsheim ohne Fenster

### Geändert
- **Kein Fenster mehr im Vereinsheim:** Der Blick auf den eigenen Platz passte nur zum Bolzplatz – vor dem Stadion wirkte er nicht mehr. An seiner Stelle gibt es drei Wand-Varianten zur Wahl, umschaltbar mit ⇄ an der Wand oder im Notizbuch (Grafik → Wand im Vereinsheim).
- **Vitrine** (Vorgabe): Meisterschaften, Pokale, Aufstiege und Erinnerungsfotos auf zwei Glasböden, die neuesten vorn. Führt ins Museum. In der klassischen Ansicht immer als Kachel dabei.
- **Mannschaftsfoto:** Der Kader in zwei Reihen in Vereinsfarben, der Torwart in seinen. Jede Saison ein neues. Führt zum Kader.
- **Große Tafeln:** Die Taktiktafel zeigt die Nachnamen der Aufstellung, die Pinnwand den Tabellenausschnitt um den eigenen Platz, der Kalender die nächsten drei Termine mit Liga, Pokal und Europapokal (Pokaltermine rot).
- Auf schmalen Handys hochkant steht die ganze Wand in einer Reihe, damit Tisch und Anpfiff schnell im Bild sind.

## 2026-11-08-4 – Europapokal

### Neu
- **Europapokal:** Platz 1 und 2 der 1. Liga spielen in der nächsten Saison im obersten von drei europäischen Wettbewerben, Platz 3 im zweiten, Platz 4 im dritten. Die Gegner sind erfundene Vereine aus 22 Ländern.
- **Echtes Format:** Ligaphase mit 36 Vereinen in einer Tabelle, jeder spielt acht Gegner aus vier Lostöpfen (aus jedem Topf einen zu Hause, einen auswärts, nie gegen einen Verein aus dem eigenen Land). Platz 1–8 direkt ins Achtelfinale, 9–24 in die K.-o.-Play-offs, ab Platz 25 ist Schluss. Danach Hin- und Rückspiel, bei Gleichstand nach beiden Spielen Verlängerung und Elfmeterschießen, das Endspiel auf neutralem Platz.
- **Dienstag und Donnerstag:** Weil die 1. Liga im Spiel nur zehn Spielwochen hat, gibt es zwei Europapokal-Abende je Woche (21 Uhr, Flutlicht), immer vor dem Ligaspiel am Sonntag. Das Endspiel ist am Donnerstag der letzten Woche.
- **Prämien in echter Höhe** (Beträge der Saison 2025/26): Startgeld, Sieg- und Remisprämien in der Ligaphase, Platzierungsprämie und Rundenprämien bis zum Endspiel. Alles steht unter Saison → Turnier.
- **Zwei neue Erfolge:** Europäische Nächte und Europapokalsieger.

### Geändert
- **Kein Landespokal für Profis:** Zweit- und Erstligisten spielen wie in echt keinen Landespokal mehr, sie stehen direkt im Bundespokal.

## 2026-11-08-3 – A-Jugend als eigenes Team

### Neu
- **A-Jugend mit eigener Liga:** Ab der Regionalliga spielt die A-Jugend jede Woche mit Tabelle (Mannschaft → Teams). Ohne Leistungszentrum in der Verbandsliga – wer nach der Hinrunde vorne steht, steigt direkt in die Hauptrunde der U19-Nachwuchsliga auf. Mit Leistungszentrum immer in der Nachwuchsliga: Vorrunde, dann Meister- oder Hauptrunde, die Besten spielen die Endrunde um die Meisterschaft. Talente mit mindestens fünf Einsätzen entwickeln sich schneller, je höher die Runde, desto mehr.

## 2026-11-08-2 – Regeln wie im echten Fußball

### Geändert
- **Heimrecht im Bundespokal:** Wie in der echten Spielordnung hat der Amateur gegen Profis bis zum Halbfinale immer Heimrecht. Das Finale wird neutral im Stadion gespielt. Als Zweit- oder Erstligist triffst du in den ersten beiden Runden auf Amateure und spielst bei ihnen auswärts.
- **Tabelle bei Punktgleichheit:** Nach Tordifferenz und Toren entscheiden jetzt der direkte Vergleich, die Auswärtstore im direkten Vergleich und alle Auswärtstore. Bei Welt- und Europameisterschaft zählt in der Gruppe zuerst der direkte Vergleich.

## 2026-11-08-1 – Erfolge

### Neu
- **Erfolge im Vereinsmuseum:** 19 kleine Meilensteine mit Augenzwinkern – erster Sieg, Zu-Null, Dreierpack, Kantersieg, Comeback nach zwei Toren Rückstand, der Keeper trifft, „Luftloch-König“, „Asche im Knie ×3“, „Ans Auto ×5“, erstes Eigentor, erste Rote Karte, Meister, Aufstieg, ungeschlagene Saison, Rote Laterne, Pokalsieg, Regionalliga, 1. Liga und zehn Jahre Treue. Jeder neue Erfolg steht einmal im Kreisblatt. Bestehende Spielstände bekommen Meistertitel und Aufstiege aus der Chronik still nachgetragen.

## 2026-11-07-9 – Saisonrückblick als Seite

### Neu
- **Sonderheft als Seite teilen:** Am Saisonende gibt es das Kreisblatt-Sonderheft neben dem Bild auch als eigene Seite – mit Wappen, Abschlusstabelle, allen Spielen und den Zahlen jedes Spielers (Einsätze, Tore, Vorlagen, Notenschnitt). Verschicken per Messenger oder Mail, öffnet sich in jedem Browser, auch ohne Internet. Auch ältere Sonderhefte im Archiv lassen sich teilen; dort fehlen nur Tabelle, Spiele und Kader.

## 2026-11-07-8 – Mehr englische Namen

### Neu
- **Englische Karrieren mit mehr Namen:** Neue Karrieren auf Englisch würfeln aus deutlich mehr Vor- und Nachnamen – auch walisische, schottische und nordenglische, dazu mehr Namen in allen Herkunftsgruppen. Bestehende Spielstände behalten ihre Spieler.

## 2026-11-07-7 – Tiefer Platz und echter Wind

### Neu
- **Tiefer Platz:** Regnet es zwischen Oktober und März, weicht Rasen oder Asche auf. Der Ball bleibt im Matsch hängen, Laufen kostet spürbar mehr Kraft, es fallen weniger Tore. Die Spielkarte warnt vorher. Kunstrasen bleibt nur nass.
- **Wind mit Wirkung:** Bei Sturmböen treiben hohe Bälle jetzt deutlich ab – flach spielen lohnt sich.

## 2026-11-07-6 – Gegner-Check

### Neu
- **Gegner-Check vor dem Spiel:** Auf der Spielkarte unter „Heute“ steht jetzt, was du über den nächsten Gegner weißt: Form der letzten fünf Spiele, Tabellenplatz, Stärke, Spielweise, Stärken und Schwäche und wer bei ihnen am gefährlichsten ist.
- **Je besser beobachtet, desto genauer:** Kennst du die Spieler kaum, siehst du nur eine grobe Spanne. Mit „Gegner beobachten“ (kostet eine Aktion der Woche) und einem Tipp vom Wirt wird der Bericht genauer – bis zu System und Schwachstelle.

## 2026-11-07-5 – Stadionbau sichtbar

### Neu
- **Das Stadion wächst mit:** Auf dem eigenen Großfeld siehst du die Ausbaustufen der Tribünen jetzt im Spiel. Stadionausbau: Stehwälle hinter beiden Toren. Drittliga-Stadion: eine überdachte Haupttribüne hinter dem Vereinsheim mit Sitzschalen in Vereinsfarben, dazu ein Gästeblock. Arena: Dächer über den Kurven und ein flacher Rang auf der Kameraseite. Sitzplatzausbau: Sitzschalen auch hinter den Toren. Großarena: ein zweiter Rang und höhere Kurven. Mit Namensrechten steht der Stadionname unter dem Dach.
- **Eröffnungsbild:** Bei Heimspielen im ausgebauten Stadion zeigt die Kamera vor dem Anpfiff kurz die Ränge und zoomt dann aufs Spielfeld.

### Behoben
- **Stahlrohrtribüne:** Mit „Sitzplätze“ sollte auf dem Großfeld die Stahlrohrtribüne stehen – im Ligaspiel wurde sie bisher nicht gezeichnet.

## 2026-11-07-4 – Zweite Mannschaft

### Neu
- **Zweite Mannschaft:** Ab der Regionalliga meldest du unter Mannschaft → Teams eine Zweite. Sie spielt in einer eigenen Liga mit 16 Mannschaften, Tabelle, zwei Aufsteigern und drei Absteigern; die Spiele laufen im Hintergrund, das Ergebnis steht jeden Montag im Chat.
- **Spielpraxis:** In der Zweiten spielt, wer am Wochenende bei der Ersten nicht zum Einsatz kam, dazu A-Jugendliche ab 18; die übrigen Plätze besetzen die eigenen Amateure der Zweiten. Wer mindestens fünfmal in der Zweiten spielt, entwickelt sich wie ein Ergänzungsspieler statt wie einer, der nur auf der Bank sitzt. Einsätze in der Zweiten zählen halb, wenn es um Ärger wegen fehlender Spielzeit geht. A-Jugendliche mit fünf Einsätzen entwickeln sich 15 % schneller.
- **Regeln wie beim DFB:** Eine neue Zweite beginnt in der untersten Klasse (Kreisklasse C). Zwei Mannschaften eines Vereins spielen nie in derselben Liga – die Zweite höchstens eine Liga unter der Ersten, die eines Drittligisten nie in der Regionalliga. Steigt die Erste ab, wird die Zweite wenn nötig zurückgestuft.
- **Kosten:** Schiedsrichter, Fahrten und Meldegeld, je nach Liga der Zweiten 80 bis 200 € pro Woche.

## 2026-11-07-3 – Trainerteam ab der Regionalliga

### Neu
- **Trainerteam:** Ab der Regionalliga stellst du unter Mannschaft → Training einen Torwarttrainer, einen Athletiktrainer und einen Physiotherapeuten ein.
- **Bewerber und Gehalt:** Jede Saison melden sich je Aufgabe zwei Leute, ein günstigerer und ein erfahrener. In der Regionalliga arbeiten sie auf Minijob-Basis (höchstens 603 € im Monat, die Grenze für 2026). Ab der 3. Liga sind sie in Vollzeit angestellt; das Gehalt orientiert sich an den üblichen Gehältern für Athletiktrainer und Physiotherapeuten und steigt mit Liga und Erfahrung. Das Gehalt geht jede Woche von der Kasse ab; ist sie leer, geht die Person. Nach einem Abstieg unter die Regionalliga sucht sich das Trainerteam einen neuen Verein.
- **Wirkung:** Mit einem Torwarttrainer entwickeln sich Torhüter bis zu 20 % schneller. Ein Athletiktrainer senkt die Verletzungen um bis zu 10 % und macht schneller wieder fit. Mit einem Physiotherapeuten sind Verletzte bis zu 15 % schneller zurück. Je erfahrener, desto stärker die Wirkung.

## 2026-11-07-2 – Taktik im Spiel umschalten

### Neu
- **Taktik-Vorlagen im Spiel:** Im Taktik-Blatt stehen jetzt alle gespeicherten Taktiken unter „Meine Taktiken“. Ein Tipp stellt Stil, System und Spielplan auf einmal um.
- **Umschalten nach Plan:** Unter Mannschaft → Taktik kannst du bis zu zwei Regeln festlegen: ab welcher Minute (30 bis 85), bei welchem Spielstand (egal, Führung, Unentschieden, Rückstand) und auf welche Vorlage. Beispiel: „ab Minute 70, bei Führung → Mauern“. Die Mannschaft stellt dann von selbst um – an der Seitenlinie, im Liveticker und im simulierten Spiel. Die Minute zählt auf 90 Minuten gerechnet, damit „ab 70“ auf jedem Platz die Schlussphase meint.
- **Im Spiel im Blick:** Das Taktik-Blatt zeigt, welche Regel noch wartet; du kannst sie für dieses Spiel streichen. Beim Umschalten erscheint ein kurzer Hinweis.

## 2026-11-07-1 – Bugsuche: Fehler aus langen Karrieren

### Behoben
- **Jugendspieler zum Profiverein:** Wenn du erst „Bleib doch bei uns …“ gesagt hast und er trotzdem ging, wurde die Ausbildungsentschädigung doppelt gebucht und der Zeitungsartikel stand später zweimal im Chat.
- **Entscheidungen der Woche:** Ist ein Beteiligter inzwischen nicht mehr im Verein (Wechsel, Vertragsende), steht jetzt „Hat sich erledigt“ – vorher konnte das Spiel an dieser Stelle hängen bleiben.
- **Alte Herren:** Ein Ehemaliger, der zu den Alten Herren gegangen war, konnte zur neuen Saison zusätzlich bei einem Gegner unterkommen und spielte dann für zwei Mannschaften.
- **Chatgruppe:** Zwei Gesperrte schreiben nicht mehr denselben Satz – jeder hat seinen eigenen.

## 2026-11-06-6 – Neues Startbild und Blick aus dem Vereinsheim

### Neu
- **Startbild neu gezeichnet:** Sonntagmorgen auf dem Dorfplatz, jetzt gestochen scharf auf jedem Bildschirm – jedes Bildpixel ist gleich groß. Mehr zu sehen: das Dorf mit Kirche, die tief stehende Sonne, eine kleine Tribüne, Vögel, Rauch vom Grill und der Platzwart, der mit dem Kreidewagen die Linien nachzieht. Logo und Schrift überdecken nichts mehr, auf flachen Bildschirmen wird das Logo kleiner.
- **Fenster im Vereinsheim:** Unter „Heute“ schaust du jetzt von oben auf den Platz, wie aus dem ersten oder zweiten Stock.

### Behoben
- **Eigene Jugend in höheren Ligen:** Spieler aus der eigenen Jugend, Söhne ehemaliger Spieler und Kinder des Trainers kamen immer mit Kreisliga-Stärke hoch – in der 1. Liga war selbst ein Toptalent chancenlos. Jetzt kommen sie eine Stufe unter dem Niveau der Liga hoch, in den Profiligen zwei Stufen darunter.
- **Doppelte Spieler nach Auf- oder Abstieg:** Beim Zusammenstellen der neuen Liga konnte ein Spieler der Alten Herren gleichzeitig im Kader eines Gegners landen.
- **Sommerfest:** Der Spieler, der nach dem Fest mitspielen will, kommt jetzt vom Niveau der eigenen Liga und spielt sicher nirgendwo sonst.

## 2026-11-06-5 – Tutorial für den Einstieg

### Neu
- **Wählbares Tutorial:** Nach der Vereinsgründung fragt das Spiel, ob du eine kurze Führung möchtest.
  - **Rundgang durchs Vereinsheim:** elf Schritte von „Heute“ über Handy, Aufstellung, Taktik, Training, Transfers, Saison, Kasse und Anlage bis zur Kneipe. Jeder Schritt öffnet seinen Reiter und hebt hervor, worum es geht.
  - **Erster Spieltag an der Seitenlinie:** Hinweise zu Taktik und Zurufen, Wechseln, Co-Trainer, Lagekarte und Halbzeit – jeweils dann, wenn es so weit ist. Solange ein Hinweis offen ist, steht das Spiel.
  - Jederzeit mit „Tutorial beenden“ abbrechbar, in den **Einstellungen → Spiel** neu startbar. Am Rechner geht es mit Enter weiter.

### Behoben
- **Jugend passte nicht zur Liga:** Der neue A-Jugend-Jahrgang (und neue Spieler der Alten Herren) kam aus dem ganzen Spielerpool – so standen schon in der Freizeitliga 17-Jährige mit Stärke 70 bis über 100 im Verein. Jetzt kommt er wie Zugänge von außen vom Niveau der eigenen Liga. Dasselbe galt für den Spielertrainer, wenn man keinen eigenen anlegt.
- **Einwurf:** Gegner halten jetzt 2 m Abstand zum Werfer, wie in Regel 15. Vorher stellte sich oft einer direkt davor, und der Ball prallte gleich zurück ins Aus.
- **Winterpause:** Die Gerüchteküche war ausgegraut, weil es in der Pausenwoche keine Aktionen gab. Jetzt gibt es die üblichen zwei – die Wechselperiode ist ja offen.

## 2026-11-06-4 – Vereinsgelände: Training, Medizin, Geschäftsstelle, Jugend und Umfeld

### Neu
- **Sechs neue Ausbau-Bereiche** im Vereinsheim, je in drei Stufen von Ehrenamt bis Profi:
  - **Trainingsgelände:** Torwart- und Athletikecke, Trainingshalle, Trainingszentrum – alle Spieler entwickeln sich schneller.
  - **Teamgebäude:** Kraftraum, Regeneration mit Sauna und Eisbecken, Videoraum – schneller wieder fit, weniger Verletzungen, mehr Wissen beim Spiel-Anschauen.
  - **Medizin:** Behandlungsraum, Physiotherapie, medizinische Abteilung – kürzere Ausfälle und weniger Verletzungen.
  - **Geschäftsstelle:** Vereinsbüro, Geschäftsstelle, Marketing und Ticketing – mehr Geld von Sponsoren, mehr Zuschauer.
  - **Jugend:** Jugendhaus, Schulkooperation, Jugendinternat, Nachwuchsleistungszentrum – mehr und bessere Talente.
  - **Stadionumfeld:** Parkplatz, Fanshop, Vorplatz mit Shuttle – mehr Zuschauer und Einnahmen am Spieltag.
- **Nachwuchsleistungszentrum ab der 2. Liga Pflicht** für die Zulassung, wie in echt. Wer schon in der 2. oder 1. Liga spielt, hat es.

### Geändert
- **Übersichtlichere Menüs:** höchstens zwei Ebenen. Im Verein gibt es keine Unterreiter mehr – Kasse, Anlage, Vereinsleben, Trikot & Wappen, Museum und Du sind eigene Reiter (das Präsidium steht unter „Du“). Jugend, Frauen und Alte Herren stehen zusammen unter **Mannschaft → Teams**.
- Die Anlage ist nach drei Themen sortiert: Platz und Stadion, Mannschaft, Verein. Der Wappen-Editor klappt erst auf Wunsch auf.
- Reiter laufen am Handy nicht mehr seitlich aus dem Bild, sondern stehen in einem ordentlichen Raster; die Kadergrenze-Knöpfe bleiben beisammen.

## 2026-11-06-3 – Eintrittspreise, Dauerkarten und ein Kader, der nicht leerläuft

### Neu
- **Eintrittspreise:** ab der Bezirksliga selbst festlegen, 50 bis 200 % des Ligapreises. Billiger bringt mehr Zuschauer (und Durst an der Theke), teurer kostet spürbar Zuschauer und lohnt sich nur, wenn sonst Leute draußen bleiben. Ab dem Drittliga-Stadion gibt es einen eigenen Sitzplatzpreis.
- **Dauerkarten:** 20 % unter der Tageskarte, Geld zum Saisonstart (oder sofort für die restlichen Heimspiele). Die Inhaber kommen auch bei Regen.

### Behoben
- In den Profiligen konnte der Kader leerlaufen: Liefen alle Verträge aus und verlängerte man nicht, stand nach einer Saison kein Spieler mehr da. Jetzt verlängert der Verein notfalls die Besten um ein Jahr, damit mindestens elf plus drei Spieler bleiben – mit einem Hinweis im Chat.
- Ereignisse mit leerem Kader stürzten ab.

### Technik
- Hintergrundspiele können parallel in Web Workern laufen (gleiche Ergebnisse, vorerst nur zum Testen eingeschaltet).

## 2026-11-06-2 – Weltmeisterschaft, Europameisterschaft und Kontinentalturniere

### Neu
- **Turniere der Nationalteams:** Weltmeisterschaft (48 Teams), Europameisterschaft (24), Afrika- und Asienmeisterschaft (je 24), Südamerika (16), Nord- und Mittelamerika (16) und Ozeanien (8) – im echten Rhythmus, mit Gruppen, besten Dritten und K.-o.-Runde. Länder echt, Namen neutral, alle Spieler erfunden.
- **Nominierung ab der Regionalliga:** Eigene Spieler fahren zu ihrem Land, wenn es dabei ist und sie gut genug sind. Die Herkunft entscheidet; wer zwei Länder hat, spielt oft für das, in dem er lebt.
- **Im Stadion ansehen:** Die Spiele ihres Landes laufen in 3D im Turnierstadion, beide Teams von der KI. Oder nur das Ergebnis, oder das Turnier vorspulen.
- **Marktwert:** Einsätze, Tore und weite Wege heben Gehaltsforderung, Ablöse und Kaufpreis – voll für zwei Saisons, dann halb.
- **Entschädigung:** Bei der Weltmeisterschaft zahlt der Weltverband 5000 € je Spieler und Tag.
- **Winter:** Afrika- und Asienmeisterschaft laufen in der Winterpause; wer weit kommt, fehlt danach Ligaspiele.
- **Qualifikation:** Vor jedem Turnier spielen die Länder ihres Kontinents Gruppen mit Hin- und Rückspiel; weiter sind die Gruppensieger und die besten Zweiten. Auch große Länder können scheitern – das steht im Kreisblatt.

## 2026-11-06-1 – Vereinswechsel im Sommer

### Neu
- **Anfragen im Sommer:** Wer die Saison unter den ersten drei beendet, bekommt Anfragen aus der Liga darüber, als Meister zwei. In der 1. Liga melden sich Vereine aus der oberen Tabellenhälfte derselben Liga.
- **Zusage am Saisonende:** Ein Tipp auf den Verein sagt zu, ein zweiter nimmt die Zusage zurück. Der Wechsel gilt zur neuen Saison: Der neue Verein spielt dort, wo er nach Auf- und Abstieg steht, mit neuem Kader und Spielplan. Kasse, Anlage und Sponsoren fangen neu an; Familie, Auszeichnungen und die eigene Figur kommen mit. Der alte Verein spielt als Gegner weiter.
- **Entlassen im Sommer:** Dazu ruft ein Verein aus der Liga darunter an.

## 2026-11-05-7 – 2. Liga und 1. Liga

### Neu
- **2. Liga und 1. Liga:** Die Pyramide reicht jetzt bis ganz nach oben, mit je sieben erfundenen Vereinen. Der Meister der 3. Liga steigt wieder auf, wenn er die Zulassung hat.
- **Geld wie in echt im Schnitt:** Gehälter, Fernsehgeld, Vermarktung und Eintritt sind aus dem Wirtschaftsbericht der Profiligen hergeleitet, die Zuschauer aus den Ligaschnitten 2023/24.
- **Zulassung:** 2. Liga mit 15 000 Plätzen (3000 überdachte Sitzplätze), Rasenheizung und Flutlicht mit 1200 Lux; 1. Liga mit 8000 Sitzplätzen und 1800 Lux.
- **Neue Ausbauten:** Rasenheizung (keine Platzsperre mehr bei Frost und Schnee), Flutlicht mit 1200 und 1800 Lux, Sitzplatzausbau, Großarena für 50 000.
- Aus der 2. und 1. Liga spielen alle Vereine den Bundespokal.

### Geändert
- Die Rundenprämie im Bundespokal ist auf den echten Betrag gedeckelt – in der 1. Liga wären es sonst Millionen je Runde gewesen.
- Pyrostrafen in der 2. und 1. Liga höher.

## 2026-11-05-6 – Mehrere Wechsel, eigene Taktiken, schärfere Figuren

### Neu
- **Mehrere Wechsel auf einmal:** Im Wechselmenü ein Paar wählen, „+ Weiterer Wechsel“ (oder Leertaste), das nächste Paar wählen – alle gehen beim nächsten Stopp zusammen. Eingeplante Wechsel stehen in einer Liste und lassen sich wieder streichen.
- **Wechselregeln nach Liga (recherchiert):** Freizeitliga beliebig oft; ab der Kreisklasse fünf Wechsel, wie bei den Herren-Amateuren (Sächsischer FV, § 56 Abs. 7 Spielordnung; Württembergischer FV, Schiedsrichter-Merkblatt 2024/25 – bisher vier bis zur Kreisliga A); in Regionalliga und 3. Liga fünf Wechsel in höchstens drei Unterbrechungen, die Halbzeit zählt nicht mit (DFB-Fußballregeln, Regel 3). Rückwechsel weiter nirgends.
- **Taktiken speichern:** Unter Mannschaft → Taktik „Meine Taktiken“: System, Spielstil und Spielplan unter einem Namen ablegen (bis zu acht), mit einem Tipp wieder einstellen, löschen oder unter gleichem Namen überschreiben. Die Taktiken gehören dir und kommen bei einem Vereinswechsel mit.
- **Abwerben mit Ablöse:** Wird in der Regionalliga oder 3. Liga ein Vertragsspieler abgeworben, zahlt der neue Verein jetzt Ablöse – vorher ging er ablösefrei.

### Geändert
- **Grafik:** Die Figuren haben eine eingebackene Schattierung (Unterseiten dunkler, jedes Körperteil unten etwas dunkler als oben) und eine Stufe mehr Licht – Hose, Beine, Arme und Kopf setzen sich deutlicher ab. Dazu Schuhsohlen in Kontrastfarbe. Kein zusätzlicher Draw Call, rund 24 Dreiecke mehr je Figur.
- **Trikots gleichmäßig:** Längsstreifen, Nadelstreifen, Ringel, Karo, breite Querstreifen, Kantenstreifen, Doppel- und Ton-in-Ton-Streifen liegen jetzt spiegelgleich zur Mitte und passen an den Kanten zu Seite und Rücken – vorher wirkten sie versetzt. Das Kreuz sitzt mittig.

## 2026-11-05-5 – Neue Trikots, Namen, Ereignisse und Sprüche

### Neu
- **Trikotvorlagen nach Farben:** 18 neue Muster, im Editor sortiert in einfarbig (Ton in Ton – Streifen, Ringel, Karo, Diagonale, Schattenverlauf und Pixel als dunklere oder hellere Schattierung der Hauptfarbe), zweifarbig (Doppelstreifen, Mittelstreifen, Kreuz, V-Brust, Saumband, Viertel) und dreifarbig (Trikolore, drei Bänder, Doppelring, Streifenpaar, Doppelwinkel, Schulter mit Kante). Die Retro-Muster bleiben eine eigene Gruppe.
- **Mehr Namen:** neue deutsche Karrieren bekommen mehr Vor- und Nachnamen in jeder Herkunftsgruppe (Namensauflage 9). Werte und Aussehen der Spieler bleiben gleich.
- **Ereignisse ab der Oberliga:** Pressekonferenz nach Niederlagen, der Berater will mehr Gehalt, Fanprotest gegen Preise, Verbandsstrafe für Pyrotechnik, VIP-Abend der Sponsoren, ein Social-Media-Ausrutscher, die Rasenheizung bei Frost, ein Zweitligist will dein Talent, das Fernsehen verlegt auf Montag, Dopingkontrolle, Livestream-Angebot in der Regionalliga.
- **Chat:** 20 neue Nachrichten rund um den Verein – Profi-Alltag (Eisbad, GPS-Daten, Fanshop, Mannschaftsbus) erst oben, Amateur-Alltag (Pfandkasse, Trikotwäsche, Bratwurststand) unten – dazu 15 neue Zusagen und 8 neue Absagen.

### Geändert
- **Alle Ereignisse geprüft** (193 Stück), ob sie zu Liga, Platz und Professionalität passen. Was oben nicht passt, kommt dort nicht mehr: z. B. Arbeitseinsatz, Tombola, Trikots einlaufen lassen, Fahrgemeinschaft, Platzwart Walter, Aufwandsentschädigung, „Sportgericht im Nebenzimmer“. Berufsgeschichten (Schicht, Montage, Beförderung) gibt es bis zur Regionalliga, in der 3. Liga nicht mehr. Platzereignisse (Platzsperre, Sturm, Schnee, Arbeitseinsatz) nicht in der Halle, der Nachbar vom Hinterhof nur auf kleinen Plätzen im Wohngebiet. Die Lizenz-Erinnerung kommt ab der Landesliga vom Verband statt vom Kreis.
- Ebenso die Chat-Nachrichten: Nachbarn am Zaun, Bettlaken-Banner oder die nasse Kabine gibt es oben nicht mehr.

## 2026-11-05-4 – Tastenhilfe aus dem Weg

### Behoben
- **Tastenhilfe:** Das Feld mit den Tasten (1–4 Zurufe, X Auswechseln …) saß oben rechts neben der Anzeigetafel und verdeckte bei mittlerer Fensterbreite den Namen der Gastmannschaft. Es sitzt jetzt darunter und blendet sich nach acht Sekunden aus; mit H holst du es zurück.

### Geändert
- Neue Karrieren sind schneller angelegt (die Spielerlisten werden nur noch einmal gebaut).
- Die 3D-Grafik läuft auf three.js r187 statt r186. Geprüft auf sechs Spielorten tags und abends: gleiche Draw Calls, gleiche Helligkeit, gleiches Bild.

## 2026-11-05-3 – Der Stuhl wackelt

### Neu
- **Rückhalt im Vorstand:** Der Vorstand misst jedes Ligaspiel am Saisonziel. Wie streng, hängt an der Liga: in der Freizeitliga gar nicht, in den Kreisligen kaum, ab der Landesliga deutlich, in Regionalliga und 3. Liga hart. Zu sehen unter Verein → Du.
- **Warnung und Ultimatum:** Sinkt der Rückhalt, kommt erst eine Warnung, dann ein Ultimatum – vier Punkte aus den nächsten drei Ligaspielen. Klappt es nicht, bist du entlassen. Im Sommer gibt es notfalls ein Ultimatum für den Saisonstart.
- **Neuer Verein:** Nach der Entlassung melden sich bis zu drei Vereine derselben Liga. Du übernimmst Kader, Tabellenplatz und Spielplan; Kasse, Anlage, Sponsoren und Jugend fangen neu an. Dein alter Verein spielt weiter – ihr trefft euch wieder.
- **Als Präsident:** Die Mitglieder machen Druck. Ein knapp verlorener Misstrauensantrag kostet den eingestellten Trainer, ein deutlich verlorener (oder der zweite binnen zwei Saisons) dich das Amt – dann geht es als Trainer bei einem anderen Verein weiter.
- Gilt für neue Karrieren.

## 2026-11-05-2 – Regionalliga und 3. Liga

### Neu
- **Zwei Ligen mehr:** Über der Oberliga kommen die Regionalliga (je nach Bundesland Nord, Nordost, West, Südwest oder Bayern) und die 3. Liga. Die Gegner sind eine bzw. zwei Ligen stärker als in der Oberliga, es kommen deutlich mehr Zuschauer, in der 3. Liga gibt es Fernsehgeld.
- **Verträge:** Ab der Regionalliga sind deine Spieler Vertragsspieler mit Monatsgehalt und Laufzeit; das steht im Spielerprofil. Im letzten Vertragsjahr kannst du verlängern – wer sauer ist, will nicht. Wer nicht verlängert, geht im Sommer ablösefrei. Vorzeitig auflösen kostet eine Abfindung.
- **Ablöse:** Spieler von Profivereinen kosten Ablöse statt Ausbildungsentschädigung; der Transfermarkt zeigt dazu die Gehaltsforderung.
- **Zulassung:** Für die Regionalliga braucht ihr ein Stadion für 2500 und Flutlicht, für die 3. Liga 5001 Plätze mit 2000 Sitzplätzen und Flutlicht mit 800 Lux – dazu eine Rücklage auf dem Konto. Was noch fehlt, steht unter Verein → Anlage. Ohne Zulassung kein Aufstieg.
- **Aufstiegsverzicht:** Jeder Verein kann auf den Aufstieg verzichten, meist aus Geldgründen – unten öfter als oben. Verzichtet der Meister deiner Liga, steigt der Zweite direkt auf. Der Meister der 3. Liga verzichtet vorerst immer, eine 2. Liga gibt es noch nicht. Die besten vier der 3. Liga spielen im überregionalen Pokal.
- Gilt für neue Karrieren.

## 2026-11-05-1 – Weltklasse, Führungsspieler, Star der Liga

### Neu
- **Verdeckte Boni:** Manche Spieler haben etwas Besonderes, das nicht in der Stärkezahl steht. Du entdeckst es mit der Zeit – nach einigen Einsätzen, mit Co-Trainer früher, durch Scouting sofort. Dann steht es auf Karte und Profil.
- **Weltklasse:** Wenn es spät im Spiel eng wird, spielt er genauer und lässt sich nicht beirren. Gemessen: in engen Schlussphasen rund ein Drittel mehr Tore für seine Mannschaft.
- **Führungsspieler:** die Stufe über dem Anführer. Neben ihm laufen die anderen mehr, unter Druck bleiben sie ruhiger, die Mannschaft zittert weniger bei knapper Führung. In der Kabine steckt schlechte Laune seltener an, Aussprachen gelingen eher.
- **Star der Liga:** Nach vier Spieltagen kürt das Kreisblatt die drei Stärksten der Liga. Gegner decken ihn enger, es kommen mehr Zuschauer, andere Vereine wollen ihn – und auf der Bank wird er sauer. Nach einem Auf- oder Abstieg ist der Titel weg.
- Gilt für neue Karrieren.

## 2026-11-04-3 – Jugend, Liebe, Schule – und Wechselstreik

### Neu
- **Talent aus der eigenen Jugend:** Wer als Kind viel Talent hatte, wird eher ein großes Talent – sicher ist es nicht, Spätzünder und Abstürze gibt es weiter. Bei eigenen Jungs ist die Einschätzung von Anfang an genauer.
- **Jugendleben:** Abiklausuren, Ausbildung mit Schichtdienst, erste Liebe und Liebeskummer, Band, Gaming, Fitnessstudio und Partys, der Führerschein. Bei den Kindern andere Hobbys und der erste Schwarm. Manches kostet Form oder Trainingszeit, manches den Spieler.
- **Internat und Gastfamilien:** Kinder, die ins Leistungszentrum gewechselt sind, wollen manchmal zurück. Ab der Verbandsliga brauchen junge Neue von weiter weg eine Gastfamilie – sonst kommt Heimweh.
- **Schlechte Laune steckt an:** Wer sauer ist, zieht bei schlechter Stimmung andere mit. Daraus werden Grüppchen in der Kabine und eine Aussprache mit dem Mannschaftsrat – wer abblockt, vergiftet das Klima.
- **Heller abends und in der Kneipe:** Abendspiele unter Flutlicht oder Laternen sind deutlich heller und kontrastreicher, ohne die Abendstimmung zu verlieren. Die Kneipe lag hinter einer halbdunklen Fläche und übernahm das Licht des Platzes – jetzt hat sie ihr eigenes, warmes Licht.
- **Wechselstreik:** Wer einen Wechsel verweigert bekommt, bleibt manchmal einfach dem Training fern, um ihn zu erzwingen. Du kannst ihn suspendieren, freigeben oder hart bleiben – dann meldet er sich womöglich ohne Freigabe ab, und ihr bekommt nichts.

## 2026-11-04-2 – Zu gut für die Liga

### Geändert
- **Zu tiefe Liga bremst (neue Karrieren):** Wer über dem Niveau seiner Liga steht, lernt weniger dazu – je Liga darüber etwas weniger Zuwachs, höchstens die Hälfte. Talent bleibt der stärkere Faktor.
- **Das fällt auf:** Auf der Spielerkarte steht „über seiner Liga“. Vereine aus der Liga darüber versuchen solche Spieler abzuwerben, und manche Spieler kommen selbst und wollen höher spielen – du kannst sie freigeben, ihnen den gemeinsamen Aufstieg versprechen oder sie halten, dann sind sie sauer.

## 2026-11-04-1 – Liganiveau, Entwicklung und Talent

### Geändert
- **Stärke mit Liganiveau (neue Karrieren):** Neben der Stärkezahl steht jetzt, zu welcher Liga ein Spieler passt, z. B. „Stärke 84 · Niveau Bezirksliga“ – auf der Spielerkarte, in der Gerüchteküche, auf dem Transfermarkt und bei dir selbst. Ist die Stärke nur geschätzt, heißt es „Niveau etwa …“. Die Ligennamen folgen deinem Verband; über der Oberliga Regionalliga bis 1. Liga.
- **Entwicklung je Liga (neue Karrieren):** Ab der Landesliga legen Spieler mehr Stärkepunkte zu – oben bewirkt ein Punkt weniger, also braucht derselbe Fortschritt mehr Punkte. Ein junger Oberliga-Spieler gewinnt in acht Saisons rund 27 statt 19 Punkte; bis zur Bezirksliga bleibt alles, wie es war.
- **Talent (neue Karrieren):** Jeder Spieler hat ein verborgenes Talent – vom Ausnahmetalent bis „ausgereizt“. Es bestimmt, wie viel ein junger Spieler zulegt und wie weit er kommt: Manche schießen nach oben, viele werden normal besser, manche bleiben fast stehen. Auf der Spielerkarte und in der Jugend steht eine Einschätzung, die mit Saisons im Verein, Spielpraxis und Co-Trainer genauer wird – und manchmal danebenliegt.

## 2026-10-31-6 – Neues Stärkemodell (neue Karrieren)

### Geändert
- **Neues Stärkemodell (neue Karrieren):** Jeder Spieler hat ein festes Niveau von Freizeitliga bis Oberliga, die Ligen liegen dadurch deutlich weiter auseinander (Freizeitliga um 54, Oberliga um 128, Profis 180–195; die Stärke geht über 99). Ein Klassenhöherer holt oben rund 80 % der Punkte, unten etwas weniger. Pass-, Annahme-, Schuss- und Zweikampffehler hängen jetzt vom Gegner ab. Laufende Karrieren spielen mit dem alten Modell weiter.

## 2026-10-31-5 – Familie und Energie je Liga

### Geändert
- **Familie und Energie je Liga:** Ab der Bezirksliga springt der Co-Trainer statt des Kapitäns ein, wenn du ausfällst (sofern das Amt besetzt ist). Ab der Verbandsliga dauern Familienkrise und Burnout eine Woche statt zwei. Im roten Bereich (unter 25) wirkt es schon vor der Krise: Bei leerer Energie schaffst du eine Sache weniger in der Woche, bei dicker Luft zuhause kommt die Familie nicht mehr mit zu den Spielen.

## 2026-10-31-4 – Mehr Leben im Chat

### Neu
- **Mehr Leben im Chat:** Vorher gezählt: 17 Nachrichten je Woche, aber fast nur Zusagen, die Spielansage und dieselbe Torjäger-Warnung. Jetzt kommt jede Woche etwas aus dem Vereinsumfeld dazu – Gemeinde, Nachbarn, Sponsoren, Fans, andere Vereine, Wetter und Unerwartetes (dieselbe Nachricht frühestens nach 16 Wochen). Spielansage und Rudelbildung-Meldung haben Varianten, die Torjäger-Warnung kommt nur noch, wenn er wieder getroffen hat.

## 2026-10-31-3 – Übersichtlicher Verein

### Geändert
- **Übersichtlicher Verein:** Der Reiter Verein war auf dem Handy fast zwölf Bildschirmhöhen lang. Jetzt hat er Unterseiten – Du, Anlage, Vereinsleben, Trikot und Wappen –, und die Ausbaugruppen lassen sich aufklappen (offen ist die Gruppe, in der gerade gebaut wird). Aus dem Präsidium führt „Ausbau im Verein“ direkt zur Anlage. Unter Jugend sind A-Jugend und Jugendteams eigene Reiter, in der Kasse lassen sich Strafenkatalog und Kassenbuch aufklappen. Keine Seite ist jetzt länger als dreieinhalb Bildschirmhöhen.

## 2026-10-31-2 – Zuschauer und Tribünen

### Neu
- **Zuschauer und Tribünen:** Unter Verein → Tribünen stehen jetzt Zuschauerschnitt der Saison, Auslastung, Rekord und die letzten Spielzeiten. Ist ein Heimspiel ausverkauft, meldet das Kreisblatt, wie viele draußen bleiben mussten und welcher Ausbau als Nächstes Platz schafft; ab der Bezirksliga wird auch der entgangene Eintritt gezählt. Neue Rekorde stehen ebenfalls im Kreisblatt.

## 2026-10-31-1 – Mehr Sponsoren

### Neu
- **Mehr Sponsoren:** Zwölf größere Firmen aus der Region (Wohnungsbau, Möbelhaus, Autogruppe, IT-Systemhaus, Klinikum, Windkraft, Hafenbank, Regionalflughafen und andere) fragen ab Bezirksliga, Landesliga oder Verbandsliga an – jetzt 72 Sponsoren. Dazu neue Werbeplätze: Rückensponsor ab Bezirksliga, Hosensponsor ab Verbandsliga. Ab Bezirksliga steht vorn auf der Brust immer eine größere Firma, sofern eine frei ist.

## 2026-10-30-7 – Rivalitäten

### Neu
- **Rivalitäten:** Neben dem Derby-Gegner der Liga entstehen jetzt Rivalitäten aus dem, was passiert: Spitzen- und Kellerduelle in der zweiten Saisonhälfte, Rudelbildung, Spieler, die zum Gegner wechseln, und ein knapp verlorenes Titelrennen. Ab „Rivale“ wird das Spiel wie ein Derby gepfiffen, es kommen mehr Zuschauer und das Ergebnis schlägt stärker auf die Stimmung. Im Sommer kühlt es etwas ab; trifft man sich nach Auf- oder Abstieg wieder, lebt die Rivalität weiter. Unter Verein steht die Liste mit allen Gründen.

## 2026-10-30-6 – Schiedsrichter mit Gesicht

### Neu
- **Schiedsrichter mit Gesicht:** Kreis, Bezirk und Verband haben jetzt ihren festen Stamm an Schiris – mit Namen, Gesicht, Art zu pfeifen (pingelig, lässt laufen, kurzsichtig, souverän) und einer Eigenheit. Dein Ligaspiel pfeift einer von ihnen, im 3D-Spiel sieht er immer gleich aus. Die Spielkarte zeigt, wer Sonntag pfeift und wie die Bilanz mit ihm ist; wer schon einmal da war, ist auch Thema im Mannschaftschat. Unter Verein stehen alle Schiris deiner Ebene.

## 2026-10-30-5 – Trainingsplan

### Neu
- **Trainingsplan:** Unter Mannschaft → Training stellst du ein, wie oft die Mannschaft trainiert (1× bis 5× je Woche, angezeigt mit dem, was in deiner Liga üblich ist) und worauf: ausgewogen, Kondition, Ball und Passspiel, Abschluss oder Zweikampf und Abwehr, dazu wahlweise Extra-Torwarttraining. Mehr Training bringt mehr Entwicklung zum Saisonende, der Schwerpunkt lenkt sie in seine Werte. Dafür kostet jeder Abend über dem Üblichen jede Woche Familie und Kraft. Wer nichts einstellt, trainiert wie bisher.

## 2026-10-30-4 – Scouting

### Neu
- **Scouting:** Auf dem Transfermarkt siehst du die Stärke fremder Spieler nur als Spanne, etwa „64–78“. Wer in deiner Liga spielt oder gegen euch gespielt hat, ist „gesehen“. Mit „Spiel anschauen“ (eine Aktion der Woche) beobachtest du einen Verein: Die Spanne wird enger, die Auffälligsten sind danach genau bekannt. Klasse und Eigenschaften zeigt erst, wer beobachtet wurde.
- **Bolzplatz:** „Zum Bolzplatz“ (eine Aktion) bringt zwei vereinslose Spieler auf die Gerüchteküche.

## 2026-10-30-3 – Die Kneipe in 3D

### Neu
- **Kneipe als Raum:** Die Stammkneipe ist jetzt ein 3D-Raum im Stil des Spiels. Hinter der Theke steht der Wirt (dein angestellter Wirt mit seinem Gesicht, sonst Kalle), am Stammtisch sitzen Opa Heinz und ein paar Spieler, zwei werfen Darts – die Pfeile bleiben stecken. Wimpelkette, Schals und Vereinsname in deinen Farben, für jede Meisterschaft ein Meisterwimpel. Die Leute trinken, reden und gestikulieren.
- **Antippen statt Menü:** Tipp eine Person an, und darunter steht, was du mit ihr machen kannst: beim Wirt eine Runde ausgeben oder ihn ausfragen, bei Opa Heinz der Stammtisch und die Taktik auf dem Bierdeckel, an der Dartscheibe das Duell, bei einem Spieler das Einzelgespräch. Alle Ansprechpartner stehen zusätzlich als Liste unter dem Raum; in der klassischen Ansicht gibt es nur die Liste.
- **Hochkant näher dran:** Auf dem Handy hochkant zeigt die Kneipe einen Ausschnitt mit größeren Figuren. Seitlich wischen schwenkt durch den Raum, und wer in der Liste gewählt wird, zu dem fährt die Kamera.

## 2026-10-30-2 – Kraft, Nerven und zweite Luft

### Geändert
- **Müdigkeit wie im echten Fußball:** Die Spieler verlieren ihre Kraft über das ganze Spiel. Gegen Ende laufen sie etwa 40 % weniger schnelle Läufe als am Anfang, wie in der Sportwissenschaft gemessen (Mohr et al. 2003); vorher waren sie schon nach einem Drittel platt. Eingewechselte bringen frische Beine. Müde Spieler schießen und passen ungenauer als frische. Auf dem Großfeld fallen dadurch mehr Tore, die Trefferquote liegt jetzt wie im echten Fußball bei gut 10 %.

### Neu
- **Nerven beim Führenden:** Wer knapp führt, bekommt in der Schlussphase Druck, nach einem Anschlusstreffer erst recht. Nervöse Spieler wackeln, Ruhepole bleiben cool und beruhigen die anderen. Der Ticker sagt es an.
- **Kraft aus dem Anschlusstreffer:** Ein Anschlusstreffer oder Ausgleich in der zweiten Hälfte setzt manchmal noch einmal Kräfte frei, nicht immer.
- **Profil „Zweite Luft“:** Manche Spieler holen sich spät im Spiel noch einmal Kraft, wenn sie müde sind.

## 2026-10-30-1 – Technik schlägt Masse

### Geändert
- **Körper im Zweikampf:** Im Schulterduell zählt der Körper etwas weniger. Gemessen war er im Sturm wichtiger als Technik und Abschluss; jetzt liegen Körper und Technik gleichauf. Abschirmen im Stehen bleibt Sache des Körpers. Torzahlen bleiben im gewohnten Rahmen.

## 2026-10-29-9 – Frauenteam mit Kader und Liga

### Neu
- **Frauenteam mit Kader und Liga:** Wer ein Frauenteam gegründet hat, findet es jetzt unter Verein → Frauen: 16 Spielerinnen mit Namen, Alter, Position, Stärke und Porträt, eine Trainerin und die Kapitänin aus der Gründung. Gespielt wird in einer eigenen Liga mit acht Mannschaften, sonntags parallel zur Ersten; die Ergebnisse kommen in die Chatgruppe. Meister steigen auf (bis zur Verbandsliga), Letzte steigen ab. Heimspiele kosten Schiri-Spesen wie bei den Frauen in Westfalen.
- **Aus der Jugend ins Frauenteam:** Mädchen aus der Jugend und deine Töchter kommen mit 16 als echte Spielerinnen in den Kader. Im Sommer hören manche auf, Neue kommen dazu.

## 2026-10-29-8 – Bunte Trikots, Hallenuhr und Hallentore

### Behoben
- **Bunte Trikots bleiben:** Bisher lief deine Mannschaft oft im weißen Ausweichsatz auf, obwohl Heim- und Auswärtstrikot bunt waren – weil ein Trikot nicht nur vom gegnerischen Trikot, sondern auch vom gegnerischen Torwart abweichen musste. Jetzt zählen nur die Feldtrikots; beißt sich ein Torwart, bekommt er eine andere Farbe (auch der der Gastgeber). Gemessen über alle Vereine und 132 bunte Trikotpaare: Ausweichsatz 36,5 % → 9,4 %.
- **Hallenuhr:** Hallenspiele zeigen jetzt 2 × 20 Minuten wie im Futsal (Verlängerung 2 × 5) statt bis zur 90. Nur die Anzeige ändert sich.
- **Hallentore und Fangnetze:** Die Tore sind rot-weiß gestreift wie Handballtore, die Fangnetze dahinter sind ein leichter Schleier statt Gitterstäben. Vorher verschwanden die weißen Tore vor der weißen Bande, und Spieler vor dem Tor sahen aus wie dahinter.

## 2026-10-29-7 – Mehr Nationalitäten

### Neu
- **Mehr Nationalitäten:** In neuen Karrieren spielen jetzt auch Spieler mit ukrainischen, rumänischen, kosovarischen, afghanischen, bulgarischen, iranischen und vietnamesischen Namen mit – im Verhältnis wie im Mikrozensus 2024. Der Anteil deutscher Namen bleibt wie bisher. Jede Gruppe hat eigene Vornamen und einen eigenen Satz im Kneipen-Dossier.
- **Keine echten Nationalspieler** dieser Länder als Spielernamen.

## 2026-10-29-6 – Retro-Trikots, neuer Trikot-Editor, Ausrüster und Trainer des Monats

### Neu
- **Retro-Trikots:** 14 neue Muster nach legendären Trikots der 90er – Zickzack, Flügel, Zacken, Krakel, Regenbogen, Konfetti, Sternschultern, Streifen mit Kante und mehr. Alle frei einfärbbar, viele mit dritter Farbe. Im Editor steht das Vorbild dabei; Wappen, Sponsoren und Hersteller gibt es nicht.
- **Ausrüster:** Ein Teamsport-Ausrüster macht neue Trikotsätze billiger, manche geben ab einer Liga einen Satz im Jahr umsonst. Zwei Angebote je Saison in der Kasse, Vertrag über drei Saisons.
- **Trainer des Monats und der Saison:** Das Kreisblatt kürt alle vier Spieltage den Trainer mit den meisten Punkten und am Saisonende den, der am meisten aus seinem Kader geholt hat. Deine Auszeichnungen stehen auf der Ehrentafel.

### Verbessert
- **Trikot-Editor übersichtlicher:** Abschnitte für Satz und Name, Muster, Schnitt und Farben; die Muster als kleine Vorschau in deinen Farben, getrennt nach Klassisch und Retro.

## 2026-10-29-5 – Stadion, Schiri-Spesen, Kadergrenze und Fahrten mit echten Preisen

### Neu
- **Stadionausbau:** Ab der Landesliga lässt sich der Platz zum kleinen Stadion ausbauen – Platz für 2500 Zuschauer, so viel verlangt die Regionalliga.
- **Kadergrenze einstellbar:** Im Kader-Reiter steht die Kadergrenze deiner Liga, mit − und + verschiebst du sie. Aufklappbar siehst du den Standard jeder Liga.

### Verbessert
- **Schiri-Spesen** wie im echten Verband: in der Kreisliga 27 €, in der Bezirksliga 35 €, ab der Landesliga mit zwei Assistenten (Oberliga 175 € je Heimspiel).
- **Abschlussfahrt und Trainingslager** kosten jetzt je Person so viel wie in echt – Mallorca rund 450 €, die Kegeltour 110 €. Jeder zahlt seinen Teil, der Verein gibt einen Zuschuss, den du in der Kasse festlegst. Je teurer es für die Spieler wird, desto weniger fahren mit.
- **Trainingslager je Liga:** unten Baggersee oder eigener Platz, ab der Bezirksliga die Sportschule des Verbands, ab der Oberliga Belek.

## 2026-10-29-4 – Regionale Namen, Tim am Fenster, graue Haare

### Neu
- **Regionale Namen:** Mit gewähltem Bundesland tragen viele Spieler, Trainer und Schiris dort typische Nachnamen – in Bayern Huber, Gruber oder Mayr, in Schleswig-Holstein Hansen oder Petersen, in Sachsen Uhlig oder Kretzschmar. Dazu kommen die Vornamen, die dort besonders häufig sind, in Bayern etwa Xaver, Josef und Korbinian (Modenamen wie Fiete oder Jonte nur bei den Jungen). Gilt für neue Karrieren.

### Verbessert
- **Älter werden:** Trainerbewerber sehen so alt aus, wie sie sind – ein 65-Jähriger ist meist grau. Spieler und Trainer werden mit den Jahren grau.
- **Keine echten Fußballer:** Der Namensgenerator erzeugt keine Namen bekannter Nationalspieler mehr.

### Behoben
- **Tim „Der Tiger“ im Hinterhof:** Er lehnt jetzt auf einem Kissen vor dem Fenster, Kopf und Arme verschwinden nicht mehr in der Wand.

## 2026-10-29-3 – Ligen bis zur Oberliga, Bundesland, voller überregionaler Pokal und Winterpause

### Neu
- **Bundesland wählen:** In der Gründungsversammlung wählst du deinen Landesverband (21 zur Auswahl). Die Ligen heißen dann wie dort, z. B. in Westfalen Kreisliga C bis Oberliga Westfalen. Die Vereine bekommen regional klingende, erfundene Namen. Die Freizeitliga bleibt die Freizeitliga.
- **Drei neue Ligen bis zur Oberliga:** Über der Bezirksliga kommen die 7. Liga (z. B. Landesliga), die 6. Liga (z. B. Westfalenliga) und die Oberliga. Mehr Zuschauer, höherer Eintritt, stärkere Gegner, höhere Kosten. Ab der Landesliga spielst du direkt im Landespokal statt im Kreis- und Bezirkspokal.
- **Auf- und Abstieg für alle:** Am Saisonende steigen auch die anderen Vereine auf und ab, in jeder Liga. Das Kreisblatt meldet, wer rauf- und wer runtergeht.
- **Bundespokal mit 64 Vereinen:** Neben deinem Spiel laufen alle anderen Paarungen mit. Im Pokal-Reiter siehst du jede Runde, und auch nach deinem Ausscheiden wird der echte Sieger ausgespielt.
- **Winterpause als eigene Woche:** Nach der Hinrunde kommt eine Woche ohne Ligaspiel, mit dem Hallenturnier. Zwischen den Turnierspielen stellst du eine eigene Turnier-Aufstellung auf.

### Hinweis
- Belegt sind die Zuschauer der Oberliga (Oberliga Westfalen im Schnitt 298 bis 462) und 5 € Eintritt in der Landesliga. Die Werte der 6. und 7. Liga sind gleichmäßig zwischen Bezirks- und Oberliga angesetzt. Hamburg und Niederrhein haben eine Klasse weniger, dort heißt die oberste Stufe „Oberliga (Spitzenstaffel)“.

## 2026-10-29-2 – Systemwechsel im laufenden Spiel

### Neu
- **System umstellen während des Spiels:** Im Taktik-Blatt an der Seitenlinie und im Liveticker wählst du ein anderes System, z. B. von 2-3-1 auf 3-2-1. Jeder Spieler übernimmt den Platz der neuen Formation, der seinem bisherigen am nächsten liegt, und läuft ihn an – bis alle stehen, wackelt die Ordnung. Muss einer dabei auf eine fremde Position, spielt er dort etwas schwächer.

## 2026-10-29 – Ecken: Torwart fängt Flanken, Abwehr deckt eng

### Verbessert
- **Ecken:** Auf dem Großfeld geht der Torwart bei Flanken in den Fünfmeterraum raus und fängt sie ab – vorher blieb er auf der Linie. Die Verteidiger gehen mit ihrem Mann zum Ball, und wer köpft, entscheidet jetzt ein echtes Kopfballduell statt einfach der Nächste. Tore nach Ecken: Großfeld etwa 9 % statt 15 %, Rasenplatz 11 % statt 13 %. Das ist noch mehr als im echten Fußball (3–5 %).
- **Weniger Kopfballtore:** Weil der Torwart mehr Flanken holt, fallen auf dem Großfeld weniger Kopfballtore und insgesamt etwas weniger Tore (im kurzen Spiel etwa 1,2).

## 2026-10-28-3 – Torwart im Strafraum

### Verbessert
- **Nahschüsse:** Auf Sportplatz und Großfeld gingen Schüsse aus dem Strafraum viel zu oft rein (21 % bzw. 32 %, real 13–16 %). Jetzt sind es etwa 16 % bzw. 22 %. Vor dem großen 7,32-m-Tor hechtet der Torwart weiter, und der Bonus für kurze Spiele ist auf großen Plätzen nicht mehr größer als auf dem 7er-Feld.
- **Kopfbälle:** Für den Torwart ist ein Kopfball aufs Tor jetzt ein Schuss – aus kurzer Distanz hat er weniger Zeit. Auf dem Großfeld sind rund 15 % der Tore Kopfballtore, wie im echten Fußball.
- **Weniger Tore auf großen Plätzen:** In kurzen Spielen fallen auf dem Großfeld jetzt im Schnitt etwa 1,5 Tore, auf dem Sportplatz 2,0.

## 2026-10-28-2 – Torwart hält Fernschüsse, Relegation mit Pause

### Verbessert
- **Torquote je Schuss:** Auf dem Großfeld ging jeder fünfte Schuss rein, jetzt etwa jeder achte. Fernschüsse aus mehr als 25 m sind fast immer gehalten, wie im echten Fußball. Weil das Spiel bei kurzer Dauer nur 2 × 3 Minuten dauert, fallen auf dem Großfeld dafür weniger Tore (im Schnitt knapp 2 statt knapp 3). Auf den anderen Plätzen bleibt es bei etwa jedem zehnten Schuss.
- **Relegation:** Nach dem Hinspiel kommt erst das Ergebnis mit „Weiter zum Rückspiel“, dann das Rückspiel.

### Behoben
- **Ins eigene Tor gelenkt:** Lenkte der Torwart einen harten Schuss „über die Latte“, fiel der Ball vor dem großen Tor oft doch hinein. Auch „um den Pfosten“ ging manchmal Richtung Tormitte.

## 2026-10-28 – Auswärtstrikot, Englische Woche, Krähe und Spielerentwicklung

### Neu
- **Auswärtstrikot:** Im Trikot-Editor schaltest du zwischen Heim und Auswärts um. Beide Sätze bestellst du zusammen für einen Preis. Sind sich die Trikots zu ähnlich, läuft der Gast im Auswärtstrikot auf, und erst wenn auch das nicht passt, im neutralen Ausweichtrikot. Vereine ohne eigenes Auswärtstrikot spielen in ihrer zweiten Farbe. Der Torwart hebt sich immer von beiden Mannschaften ab. Am Spiel steht, wer in welchem Trikot spielt.
- **Englische Woche:** Nach dem Pokalspiel unter der Woche zeigt das Vereinsheim erst das Ergebnis und „Weiter zum Sonntag“, dann das Ligaspiel. Bis Sonntag erholen sich die Beine. Zwischen Samstag und Sonntag reicht die Zeit dafür nur zum Teil. Der Bundespokal meidet die Wochen der anderen Pokale – zwei Pokale in einer Woche gibt es nur noch, wenn eine kurze Saison keinen Platz mehr hat.
- **Spielerentwicklung:** Jeder Spieler hat einen verborgenen Entwicklungstyp: normal, früh, spät, konstant, mit Durchbruch oder früh stehengeblieben. Die Liga begrenzt, wie viel geht – in der Freizeitliga weniger als in der Bezirksliga, mit Ausreißern nach oben und unten. Ein Wechsel, ein neuer Trainer oder eine neue Spielidee lässt manchmal den Knoten platzen.
- **Neuer Vorfall – die Krähe:** Eine renitente Krähe fliegt aufs Feld, hackt nach den Spielern und wird von beiden Mannschaften vertrieben.

### Verbessert
- **Teamchat:** Nachhaken, ob doch jemand kann, geht nur noch zweimal je Spieltag.
- **Namen und Geschichten:** Name, Aussehen und die Geschichte in der Kneipe passen zur Herkunft, und die Geschichten passen zur Position. Ein Torwart erzählt nicht mehr von seinen Toren. Bestehende Spielstände behalten ihre Namen.
- **Ecken:** Ecken kommen deutlich öfter im Strafraum an statt ins Seitenaus zu fliegen, auch auf dem Ascheplatz. Kopfbälle sind langsamer und weniger genau, der Torwart bleibt bei Flanken nah an der Tormitte. Tore nach Ecken bleiben noch etwas zu häufig.
- **Gewitter:** Es kommt nur noch zur passenden Jahreszeit und bei passendem Wetter, mit Donnergrollen und ersten Tropfen als Vorwarnung.

### Behoben
- **Rückwechsel:** Ausgewechselte Spieler können nicht wieder eingewechselt werden, auch nicht in der Freizeitliga.
- **Trikot nach Rolle:** Ein Torwart, der als Feldspieler aufläuft, trägt das normale Trikot und kein Torwarttrikot.
- **Relegation:** Aufstellung und Taktik lassen sich vorher wählen, und gespielt wird auf dem Platz und mit der Spielerzahl der höheren Liga – nicht mehr mit elf Mann im Hinterhof.
- **Halle:** Die Bande hinter dem Tor schließt bündig mit den Pfosten ab.
- **Ascheplatz:** Die Spielerkabine ist aus Acrylglas statt einer dunklen Platte, die im Bild wie ein schwarzer Balken aussah.
- **Wolkenschatten:** Keine Streifen mehr an den Hauswänden.
- **Fallzieher:** Die KI zieht nicht mehr aus der eigenen Hälfte ab.

## 2026-10-23-2 – Transfermarkt, Wappen-Editor und Alte Herren

### Neu
- **Transfermarkt:** Wechsel gibt es wie im Amateurfußball nur in zwei Wechselperioden – im Sommer vor dem ersten Spieltag und im Winter nach der Winterpause. In der Spielersuche findest du Spieler der eigenen Liga und der Nachbarligen; erst fragst du beim Verein um Freigabe, dann führst du das Gespräch mit dem Spieler. Ohne Freigabe geht es nur mit Wartefrist. Eigene Spieler kannst du auf die Transferliste setzen, Angebote annehmen oder ablehnen und für eine Saison verleihen. Die Ausbildungsentschädigung folgt einer echten Verbandstabelle, Handgeld bleibt unter der Amateurgrenze. Auch die CPU-Vereine tauschen untereinander Spieler, das Kreisblatt berichtet.
- **Abwerbungen erst zur Wechselperiode:** Sagt einer deiner Spieler während der Saison einem anderen Verein zu, spielt er bis zur nächsten Wechselperiode weiter für dich. Dann kommt das Angebot – du gibst ihn frei (mit Entschädigung) oder hältst ihn fest.
- **Vereinslose jederzeit:** Neue Rubrik „Vereinslos“ in der Spielersuche. Wer keinem Verein angehört, braucht weder Freigabe noch Frist – ansprechen, auf der Gerüchteküche umwerben, fertig.
- **Wappen-Editor:** Das Gründungsjahr ist einstellbar (1880 bis zum aktuellen Spieljahr), dazu 40 Muster, 15 Formen, 78 Motive und eine dritte Farbe.
- **Alte Herren:** Mit genug Ü32-Spielern im Umfeld gründest du eine Alte-Herren-Mannschaft. Sie spielt freitags alle zwei Wochen in einer eigenen Runde mit sechs Teams, der Kader kommt aus Ehemaligen, Ü32 der Ersten und neuen Gesichtern. Statt Training gibt es Bierkasse und Stimmung; beim Karriereende kann man dort weiterspielen.

### Behoben
- **Tür-Knopf:** Das Tür-Symbol oben rechts im Vereinsheim führt wieder ins Hauptmenü (seit der letzten Lieferung ohne Wirkung).

## 2026-10-23 – Trainerbefehle mit Wirkung, schnelleres Spiel

### Verbessert
- **Trainerbefehle:** Jeder Befehl ist nachgemessen (gleiche Spiele mit und ohne Befehl). „Zentrum zumachen“ war nur halb eingebaut und lässt den Gegner jetzt außen kommen. Kompakter, Tempo rein/raus, Konter absichern, Links/Rechts absichern, Mittleres Pressing, Ball halten und Mehr Risiko wirken deutlich stärker.
- **Doppelpass:** Die Wand spielt den Rückpass erst, wenn sie den Ball wirklich hat, und versucht es notfalls erneut – Doppelpässe kommen öfter an (57 → 64 %), Ablagen ebenfalls (58 → 68 %).
- **Schneller:** Die Spielberechnung braucht rund 40 % weniger Rechenzeit.

## 2026-10-22 – Präsidium, Vereinsfest, Platzpflege und Tim

### Neu
- **Spielertrainer oder nur Trainer:** Beim Karrierestart wählst du, ob du selbst im Kader stehst oder nur an der Seitenlinie. Alte Spielstände bleiben Spielertrainer.
- **Präsidium:** Nach dem Traineramt (Rücktritt oder Wechsel zu den Alten Herren) kannst du aus drei Bewerbern einen Trainer verpflichten – mit Gespräch und Feilschen ums Gehalt – und führst den Verein als Präsident: Saisonziel, Kasse, Ausbau, Trainer entlassen. Die Spiele schaust du von der Tribüne oder im Liveticker.
- **Vereinsfest:** Nach dem letzten Spieltag mit sieben Bausteinen (Grill, Kuchen, Tombola, Torwand, Elfmeterkönig, Hüpfburg, Kinderturnier), Helfern, Wetter, kleinen Pannen und Kreisblatt-Bericht.
- **Sommerturnier:** Vor dem ersten Spieltag, mit 4, 6 oder 8 Teams – als Gast oder selbst ausgerichtet. Der Pokal kommt in die Vitrine.
- **Platzpflege:** Rasen und Linien nutzen sich ab; mähen, Kreide ziehen, wässern, nachsäen – mit Helfern oder Fachbetrieb. Ein abgespielter Platz springt unebener, bei Regen oder Frost droht eine Platzsperre mit Nachholtermin am Mittwoch.
- **Pacht und Ausbau:** Verlängerungsangebot der Gemeinde, Langzeitpacht oder Grundstückskauf. Neu baubar: Kunstrasen, zweiter Platz, Stehstufen, Sitzplätze, Tribünendach, Bratwurststand und Biergarten.
- **Edelfan Tim „Der Tiger“:** Halbglatze, Vollbart, Dose in der Hand – er steht bei jedem Spiel am Rand (im Hinterhof schaut er aus dem Fenster) und jubelt, schimpft und trinkt. Dazu 19 Ereignisse, etwa „Tim schmeißt eine Runde“ nach großen Spielen oder eine Leserbrief-Geschichte über drei Wochen.

### Verbessert
- **Großfeld:** Die Kamera zeigt mehr Platz in Spielrichtung und folgt dem Ball seitlich weiter, der Ball bleibt fast immer im Bild. Strafraum (16,5 m), Torraum, Mittelkreis (9,15 m) und Elfmeterpunkt (11 m) haben echte Maße; ein Foul im ganzen Strafraum gibt Elfmeter, der Torwart nimmt dort die Hände und kommt bei Angriffen heraus.
- **Neuzugänge passen zur Liga:** In den unteren Ligen kommen kaum noch Dorfstars, Superstars oder Legenden – mit jedem Aufstieg werden die Angebote besser.
- Liga-Ereignisse (Sportgericht, Kreispokal, Fans …) kommen in den oberen Ligen wieder öfter.
- Gleichstand in Turniertabellen: Punkte, Tordifferenz, Tore, direkter Vergleich, dann Los.
- Liveticker: Die Schlussfrage sagt „wir führen“ oder „wir liegen hinten“, die Option heißt „Den Deckel draufmachen – noch ein Tor!“.

### Behoben
- Ein Pokalsieg erscheint sofort als Karte auf der Startseite.
- Auf dem Handy lässt sich die Vereinskarte auch bei langen Texten wieder mit × schließen.
- „Bild teilen“ am Saisonende lädt auf dem PC zuverlässig herunter und teilt auf dem Handy.
- Android: Spielstand exportieren und Bild teilen laufen über den Teilen-Dialog.

## 2026-10-19 – Reines Managerspiel

### Neu
- Das Hauptmenü hat nur noch drei Punkte: **Karriere**, **Spielstände** und **Einstellungen**. Im Hintergrund läuft ein Spiel als Kulisse, ohne Bedienelemente.
- Jedes Spiel mit deiner Mannschaft coachst du entweder von der Seitenlinie (Zurufe, Taktik, Wechsel, Halbzeit) oder per Liveticker. Das Elfmeterschießen läuft simuliert.

### Verbessert
- Alte Spielstände laden ganz normal weiter.

### Behoben
- Beim Tippen des Vereinsnamens (zum Beispiel mit Leertaste) greift die Spielsteuerung nicht mehr ein.

### Entfernt
- Selbst spielen (Tastatur, Gamepad, Touch-Stick) samt Spielmodus-Schalter, Schwierigkeit, Auto-Wechsel und Tastenbelegung.
- Freundschaftsspiel mit Platzwahl, die Challenges samt Belohnungen und der Spielerpool zum Durchblättern.

## 2026-10-16 – Hallenboden, Ballphysik, Körperkraft

### Neu
- Neuer Spielerwert **Körper**: Größe, Statur, Position und Alter entscheiden mit, wer den Ball abschirmt, im Zweikampf besteht oder das Kopfballduell gewinnt. Alte Spielstände bekommen den Wert automatisch.
- In der Halle hat der Boden außerhalb der Bande jetzt einen eigenen Belag; die Bande steht direkt hinter dem Tor.

### Verbessert
- Der Ball rollt realistischer: Rollwiderstand plus Luftwiderstand statt gleichmäßigem Abbremsen. Die Pässe der KI sind darauf abgestimmt.
- Auf dem Großfeld wird nicht mehr aus 40 Metern abgezogen: Schüsse kommen aus höchstens 30 Metern, die Schussdistanzen sind wesentlich realistischer.
- Schnelle Hin-und-her-Ballwechsel (Ping-Pong) sind seltener: Wer den Ball verloren hat, ist kurz gesperrt, wer ihn erobert hat, kurz geschützt.
- Bei Gewitter räumen alle den Platz schneller.
- Die Begleiter des Ersatzschiris gehen ruhig neben ihm her statt zu zappeln.
- Die Polizei trägt lange Hosen; die Wolkenschatten wandern ruhiger über den Rasen.

## 2026-10-15 – Halle und Polizei

### Neu
- In der Halle gibt es Bandenpässe: Die Mannschaften spielen den Ball über die Bande. Die Bandentür schwingt auf, wenn jemand hindurchgeht.
- Die Polizei trägt jetzt Blau mit Schirmmütze und ist nicht mehr mit dem Schiri zu verwechseln.

### Verbessert
- Die Halle ist torreicher geworden (im Schnitt rund 2 statt 1,5 Tore pro Spiel), Flachschüsse haben mehr Wumms.
- Der Ball springt auf Beton und Asphalt lebhafter, in der Halle etwas flacher wie beim Futsal.

## 2026-10-14 – Positionsfremd und Hallenspiel

### Neu
- **Positionsfremd:** Wer nicht auf seiner Position spielt, verliert Stärke – je weiter weg von der eigenen Rolle, desto mehr. Nach einigen Spielen gewöhnt man sich, und manche murren im Teamchat. In Aufstellung und Wechseltafel steht ein Hinweis.
- In der Halle kommt statt der Polizei ein betrunkener Fan über die Bande – bis der Ordner ihn durch die Tür hinausführt.

### Verbessert
- Die Halle wird flacher gespielt: Hohe Bälle gibt es nur vor dem Tor, hinter den Toren hängen Fangnetze.
- Die KI wechselt nur noch auf gleicher Position ein.

### Behoben
- In der Halle liefen Schiri und Spieler durch die Bande; jetzt gibt es dort Hindernisse und eine Bandentür.

## 2026-10-09 – Fouls, Sponsoren, 42 neue Ereignisse

### Neu
- **Fouls mit Folgen:** Trikotziehen, Schubsen, Beinstellen und Schubser im Kopfballduell. Der Schiri lässt auch mal Vorteil laufen und zeigt direkt Rot (Notbremse, grobes Foulspiel).
- **Sperren** in der Karriere – sichtbar in Kader, Aufstellung, Chat und Kreisblatt.
- Sponsoren mit **Laufzeiten von 1 bis 3 Saisons**, Kündigung gegen Vertragsstrafe und je Saison einem Wunsch (zum Beispiel Autogrammstunde, Jugendcamp oder Heimsiege). Bandenpartner auf den Banden, Ärmelsponsor am Oberarm.
- 42 neue Ereignisse: 20 mit fünf mehrteiligen Ketten (etwa Reporter-Woche, Fanclub, Platzwart-Ruhestand), 14 für Training, Ehrenamt, Schiri in der Freizeitliga und Saisonziel, 8 rund ums Sponsoring.
- Neue Animationen: Fouls sind zu sehen, nach dem Pfiff gibt es Szenen (Unschuldsgeste, Reklamieren, Trost nach Rot), der Schiri zeigt Vorteil und Karten deutlich, dazu Kopfball mit Absprung, weichere Grätsche und Dehnen.

### Verbessert
- Ab der Kreisliga A kommt niemand mehr erst zur zweiten Halbzeit (der elektronische Spielbericht ist früh freigegeben). Fehlt ein Startspieler, rückt der passendste Bankspieler automatisch nach.

### Behoben
- Gesperrte Sponsoren kamen nie wieder; jetzt verjähren sie nach drei Saisons.
- Rot im Pokal oder Hallenturnier kurz vor dem Ligaspiel sperrte zwei statt eines Ligaspiels.
- Niemand läuft mehr durch Bande, Bänke, Autos oder Wände, wenn Tauben, Hunde, Zäune oder Polizei im Spiel sind (Meldung vom 10. Oktober).
- Mehrere englische Texte und ein Vereinsname, der an einen echten Verein erinnerte, wurden korrigiert.

## 2026-10-08 – Ecken, Kopfbälle und überregionaler Pokal

### Neu
- 12 neue Saison-Ereignisse (Aufstiegsfeier, Abstiegskrise, Abschiedsspiel, Firmenlauf, Platzsperre u. a.) und ein eigenes Ereignis für das Derby-Rückspiel.

### Verbessert
- **Ecken und Kopfbälle** auf allen Feldern: Hart geschossene Bälle werden häufiger abgefälscht, Flanken sind langsamer und genauer, bei Ecken stehen Angreifer und Gegenspieler im Strafraum. Es gibt deutlich mehr Ecken und Kopfballtore.
- Die Abwehr schlägt den Ball unter Druck im eigenen Drittel jetzt auch einfach weg (Befreiungsschlag).
- Im Bundespokal sind die Profis stärker (Weiterkommen für einen typischen Bezirksligisten bei etwa 3–5 %), das Stadion ist voller.
- Bei Gewitter wartet, wer auf den Schiri warten muss, hinter der Linie statt auf dem Platz.

### Behoben
- Abgefälschte Schüsse ins Netz zählen für den Schützen und nicht mehr als Eigentor.
- Bundespokal: Zuschauerzahl und Abrechnung stimmen jetzt überein, keine doppelte Platzmiete mehr.
- Verlängerung: kurze Erholung vor der Verlängerung, Anstoß wechselt.

## 2026-10-07 – Pokal-Ausbau und Gewitter

### Neu
- **Pokal:** Bei Unentschieden wählst du in den Einstellungen zwischen direktem Elfmeterschießen und Verlängerung. Neu sind der Landespokal und der **Bundespokal** gegen fiktive Profivereine – mit Spielortwahl, Stadion und Sponsorprämien.
- Aufwärmen am Spielfeldrand und lebendigere Zuschauer.

### Verbessert
- Bei Gewitter gibt es an jedem Spielort echte Unterstände, auch im Stadion und auf dem Großfeld mit Zusatztribüne.
- Die Spielfiguren dürfen etwas detaillierter sein.

### Behoben
- Bei Gewitter läuft niemand mehr durch Hauswand, Autos oder Bande.

## 2026-10-04 – Optik, Torwart und Spielfluss

### Neu
- Aussehen: sechs neue Frisuren, drei Bärte, Stutzen runter, Schweißband, Tape und Sportbrille. Gesichter zeigen Erschöpfung, Jubel und Wut, Trikots werden nass.
- Wappen mit Schriftband (Kürzel und Jahr), Meistersternen und acht Motiven; Trikots mit vier Mustern, Kragenarten und Ärmeln in der Zweitfarbe.
- Torjubel mit Traube: Der Torschütze bleibt stehen, die Mitspieler sprinten hin.
- Torwart: Fangen je nach Ballhöhe, Fausten ein- oder beidhändig, Abwurf und Abschlag, Breitmachen, Abpraller.
- Flanken in drei Arten je nach Feldgröße (flach, halbhoch, hoch), Läufe in den Strafraum und Kopfbälle nach Flanken.
- Neue Vorfall-Reaktionen (Gewitter-Ausrutscher, Polizei beim Trainer, Taube auf der Latte, Hund, Zaun, Sprenger, Autoalarm, Ersatzschiri).
- Mehr Abwechslung in den Teamchat-Zusagen (52 statt 22 Varianten) und neue Ereignisse (Zusagen, Verspätungen, Wetter-Chat, Kreisblatt-Zitate, Wiedersehen).

### Verbessert
- Spielfluss: Einwurf mit Anlauf, weichere Übergänge zwischen Laufen, Schießen und Passen, Körpereinsatz im Zweikampf; der Torwart taucht ab und rollt ab.
- Rasen, Wolken, Figuren und Platzrand sehen besser aus.

## 2026-10-03 – Pokale unter der Woche und Außenspiel

### Neu
- **Kreispokal und Bezirkspokal** im K.-o.-Modus unter der Woche; Sponsor-Logos auf den Trikots.
- Englische Namen, Vereine, Ligen und Sponsoren (60 Sponsoren), mehr Ereignisse für höhere Ligen.
- Bratwurst- und Bierbude am Platz; Hinterhof-Tore sind sichtbar.

### Verbessert
- Die Angriffe laufen öfter über außen – mit Breite, Flügelspiel bis zur Grundlinie und Flanken statt Schüssen aus spitzem Winkel.
- Der Torwart-Hechtsprung läuft in Phasen; Spieler stehen nach Grätsche oder Sturz auf.
- Im Hochformat auf dem Handy gibt es keine leere Fläche mehr; eine entschiedene Vereinsentscheidung lässt sich minimieren.
- Taktikbefehle wurden geprüft: Die Reihenfolge ist egal, Tempo wirkt, „Stürmer fallen lassen“ greift.

## 2026-10-02 – Vereinsgründung und Android

### Neu
- **Gründungsversammlung:** Farbwahl ohne Sprung, Ehrenämter besetzt du selbst.
- Android-App als Download (die jeweils neueste Version) und Vorbereitung für den Play Store.

## 2026-10-01 – Jugend, Fitness und Bezirksliga

### Neu
- **Kreisliga A** als vierte Liga (9 gegen 9) und **Bezirksliga** (11 gegen 11 auf dem Großfeld, mit Abseits und Aufwandsentschädigung).
- **Jugend:** Ligabetrieb mit Tabelle, Spielfeste, Pfingstturnier und DFB-Stützpunkt; Kinder entwickeln sich unterschiedlich (Früh- und Spätentwickler, Schulstress, Elterntypen); Wechsel ins Leistungszentrum mit Ausbildungsentschädigung; die Brücke von der A-Jugend in die Erste über Mittrainieren, Reife und Paten.
- **Fitness:** 50 bis 100 Prozent je Spieler, Startausdauer und Verletzungsrisiko wirken auf die Aufstellung.
- Abwerbeversuche, Profivertrag und Werben als Gespräch über zwei bis vier Wochen.

### Verbessert
- „Automatisch aufstellen“ achtet auf Stärke auf der Position und Form.
- Das Vereinsheim-Fenster ist größer und näher dran.
- Der Trainer-Editor startet mit leerem Berufsfeld.

## 2026-09-30 – Das Vereinsheim als Raum

### Neu
- **Neue Oberfläche („UI 3.0“):** Das Vereinsheim ist ein Raum mit Taktiktafel, Fenster zum Platz und Tisch. Der Kader ist ein Stapel Spielerkarten, die Aufstellung eine Magnettafel, der Teamchat lebt im Handy des Trainers, dazu Kreisblatt-Seiten, Pinnwand, Wandkalender, Mappe und Notizbuch.
- Die Trainerbank bekommt einen eigenen Bereich.
- Torwart-Animationen, hohe Bälle mit Sprung, Fausten unter Druck.
- Offensive: Abschluss aus guter Lage, Doppelpass, Ablage, Rückpass und der Befehl „Kombinieren“.

### Verbessert
- Spiel und Menü laufen sparsamer mit Speicher und Rechenzeit; ein stummer Ton verbraucht keine Rechenzeit mehr.
- Tore gelten nur noch aus der gegnerischen Hälfte.

### Behoben
- Zwei Speicherlecks beim Ortswechsel und bei Vorfall-Besuchern.

## 2026-09-29 – Trainermodus 2.0 und neues Design

### Neu
- **Neues Designsystem** mit zweistufiger Navigation, Klubübersicht „Heute“, Spielerkarten und Aufstellung auf dem Platz, Taktiktafel mit Spielfeld, Vibrationseinstellung. Die Trainer-Ansicht im Spiel bekommt eine eigene Anzeige.
- Trainermodus 2.0: Passspiel, Preis des Angreifens, Spielstile und eine Endspiel-Karte.

### Behoben
- Das Spiel fror ein, wenn der Nachzügler aus dem Stau mitten im Spiel dazukam.

## 2026-09-28 – Grafik 2.0 und Trainermodus 2.0

### Neu
- **Grafik 2.0** in sieben Phasen: ganzzahliges Pixelraster mit Qualitätsstufen, Licht und Atmosphäre, neue Spieler, Zuschauer, Umgebung und Wetter, Ball und Effekte, Nachbearbeitung des Bildes.
- **Trainermodus 2.0:** Befehle mit echter Wirkung, Lagekarte, Halbzeit-Ansprache, Gegner-Trainer, Spielerprofile, „Dein Spiel“ mit Ursachenketten, Spielplan und Einsteiger-/Fortgeschrittenen-Ansicht, Wechselhinweise.
- Tricks und Akrobatik: Übersteiger, Hackentrick, Zidane-Trick, Jay-Jay-Lupfer, Fall- und Seitfallzieher.
- Zahlen in eigener, besser lesbarer Ziffernschrift.

## 2026-09-27 – Stimmung im Stadion

### Neu
- Atmosphäre: Zuschauer, Rufe, Raunen, Applaus, Tor-Tröte und Hall.
- Verletzungen im Spiel mit erzwungenem Wechsel und Unterzahl, Wechseltafel und Wechselregeln je Liga.
- Zweiter Entscheidungs-Platz für das Vereinsleben am Schwarzen Brett.
- Halbzeitlänge je Platz einstellbar (vom Hinterhof mit 2 × 1:30 bis zum Rasen mit 2 × 2:30) und wählbare Turnierlänge.

### Verbessert
- Ligen mit 8 Teams und 14 Spieltagen sind möglich.
- Stimmige Spielernamen (Herkunft zuerst, Vorname nach Jahrgang); das Aussehen passt zum Namen.
- Trainer-Zurufe auf vier echte Ansagen reduziert.

### Behoben
- Die Ecke an den ersten Pfosten funktioniert wieder.

## 2026-09-26 – Vereinsleben, Taktik und Android

### Neu
- **Drei Spielwege:** selbst spielen, Trainer in 3D oder Liveticker mit Entscheidungen. Im Trainer-Modus gibst du Zurufe von der Seitenlinie.
- **Android-App** und installierbare Web-App.
- **Vereinsleben:** Entscheidungen rund ums Vereinsheim mit dauerhaften Folgen, Teamchat mit Wirkung, Vereinsgedächtnis (Ehemalige bei der Konkurrenz, Angstgegner, Rückblenden), Beziehungen auf dem Platz, Gegner-Trainer im Kreisblatt, Spieltags-Überraschungen (Schiri fehlt, Stau, Platz doppelt belegt, Oma mit Kuchen).
- Saisonziel vom Vorstand mit Zwischenzeugnis, Vereinsmuseum mit Vitrine und Ehrentafel, Saisonrückblick als Kreisblatt-Sonderheft, Generationen (der Sohn der Vereinslegende).
- Positionsspiel und Taktik: Systeme, Spielstile, Zonenverteidigung.
- Wappen-Editor, mehr Namen, Berufe mit Boni, Sponsoren und Trikotmuster; ein Startbild mit dem Sonntagmorgen auf dem Dorfplatz.
- Die Spieldauer ist standardmäßig 2 × 2 Minuten, wählbar bis 2 × 5.

### Verbessert
- Platzkarten mit Untergrund, Partikeleffekte je Boden, Spielfiguren mit Gesicht, Frisuren und Rückennummer.
- Handy-Layout, und auf schwachen Geräten gehen Effekte automatisch aus.
- Die KI spielt mit dem Ball nach vorne statt zurück zum Torwart; der Torwart fängt nur im eigenen Strafraum.
- Ein Langzeittest über mehrere Saisons hat Schwächen im Kassenverlauf und bei der Konkurrenz aufgedeckt, die behoben wurden.

## 2026-09-25 – Die Anfänge

Der erste Tag: Aus einem Prototyp mit Parkplatz-Match wurde in einem Rutsch ein Spiel mit Karriere.

### Neu
- **Spielplätze:** Hinterhof, Stadtpark, Ascheplatz, Rasenplatz, Hallenturnier in der Winterpause; Spielformen 5 gegen 5 und 7 gegen 7.
- **Karriere:** Saisons in der Freizeitliga Kanalbezirk mit Auf- und Abstieg bis zur Kreisklasse B (mit Relegation), Transfers über die Gerüchteküche, Mannschaftskasse mit Bußgeldkatalog, Sponsoren, Jugendabteilung, Vereinsheim zum Ausbauen, Stammkneipe, Stadtmeisterschaft im Sommer.
- **Lebensgeschichten:** Ereignisse mit vielen Ausgängen, Derbys, Beziehungsdramen, Langzeitgeschichten (Platzverkauf, Jubiläum, Fusion) und Karriereende mit Nachfolge.
- Wetter und Jahreszeiten, Spielvorfälle (Hund, Zaun, Autoalarm, Polizei, Gewitter, Sprenger, Ersatzschiri), Hobby-Schiris mit Karten.
- Komplette **englische Übersetzung** mit Sprachwahl, Spielstände mit drei Speicherplätzen samt Export und Import.
- Liveticker für simulierte Spiele, Freistöße und Ecken selbst gestalten, Elfmeterschießen im Turnier.

### Verbessert
- Das Spielgefühl: aktive Mitspieler, echtes Passspiel mit Zielhilfe, Torwart mit Reaktionszeit, kompaktere Abwehr, Eins-gegen-eins.
- Grafik: Kontaktschatten, Farbkorrektur, Wetter-Looks, Gegenlicht.
