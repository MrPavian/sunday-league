# 09 – Umsetzungsplan

Reihenfolge für die Pakete aus [03](03_GAMEPLAY_SYSTEMS.md) und [04](04_SYSTEM_ARCHITECTURE.md). **Nichts davon ist freigegeben.** Jede Stufe braucht ein eigenes Ja,
jede Schicht einen Schalter, der zuerst aus ist, und wird vor dem Einschalten gemessen.

## Die Stufen

| Stufe | Bedeutung | Pakete | Was der Spieler merkt |
|---|---|---|---|
| **P0** Grundlage | Ohne das trägt der Rest nicht | PM-01, 02, 03, 04 | Der Modus endet nicht mehr mit dem ersten Präsidenten |
| **P1** Kern | Die großen Entscheidungen | PM-05, 06, 07, 08, 09, 10 | Menschen, Wahlen, Erinnerung |
| **P2** Tiefe | Die Welt dahinter | PM-11, 12, 13, 14, 15, 16 | Jahrzehnte fühlen sich verschieden an |
| **P3** Glanz | Höhepunkte | PM-17, 18, 19, 20 | besondere Momente |
| **P4** Später | nur, wenn P0 bis P3 stehen | Kredit, Sportdirektor, Fangruppen, Übernahme, Vereinsauflösung beim Nachbarn, Transferkonkurrenz | – |

Aufwand: **S** ein Arbeitsgang, **M** zwei bis vier, **L** fünf bis acht, **XL** mehr. Ein Arbeitsgang ist so viel wie eine der letzten
Lieferungen (zum Beispiel „Presserunden“): bauen, messen, testen, auf den Hauptzweig. Das sind Schätzungen.

## P0 – Grundlage

| Paket | Ausgangslage | Ziel | Braucht | Aufwand | Risiko | Fertig, wenn |
|---|---|---|---|---|---|---|
| **PM-04** Fehler F-01 bis F-07 | in [01](01_CURRENT_STATE_AUDIT.md) belegt | behoben oder bewusst gelassen | – | S | F-01 und F-06 verändern die Kasse | je Fehler ein Test, der vorher scheitert; Messung der Kasse in Liga 9 bis 12 |
| **PM-01** Nachfolge im Präsidium | Nachfolger wird immer Trainer | Präsident folgt auf Präsident | – | S–M | viele Abfragen auf „als Präsident begonnen“ | Lauf über 60 Saisons mit drei Präsidenten; Trainer und offene Geschichten laufen weiter; Trainerkarrieren bitgleich |
| **PM-03** Schlanke Spielstände | bis 805 KB, wächst weiter | unter 500 KB nach 30 Saisons | – | S–M | Anzeigen erwarten alte Einträge | Größe nach 30 Saisons gemessen; Museum, Rückblick und Auszeichnungen unverändert lesbar |
| **PM-02** Vereinsgedächtnis | Chronik ist nur Text | Einträge mit Art, Person, Gewicht | SAV-03, PM-03 | M | Umstellung vieler Aufrufer | alte Chronik vollständig lesbar; `recall` findet Person über 20 Saisons; Vereinswechsel behält den Lebenslauf |

**Stand 2027-01-02:** PM-04 und PM-01 sind gebaut und eingeschaltet (Nutzer-OK „Ja einschalten“).

- **PM-04:** F-02 bis F-05 sind behoben, zu jedem Fund gibt es einen Test, der auf dem alten Stand scheitert (`tests/praesidentenfehler.test.js`). Die drei Geldteile (F-01, F-06, F-07) sind an, Messung unten. Die Grenze für Zuschüsse gilt erst ab der Regionalliga (`CASH_RULE.capFrom`): Nur dort ist sie gemessen, und in der Freizeitliga wären sechs Heimspiele 144 € im Jahr, weniger als eine einzige Strafe.
- **PM-01** (`src/career/succession.js`, Schalter `SUCCESSION.office`, an): Nach dem Abtritt kommt erst die Frage „Präsidium oder Mannschaft?“, dann höchstens vier Namen (Kind, Vize, Jugendleitung, Ehemaliger, Kapitän) oder eine neue Person. Trainer, Bau, Zukunftsplan, Versprechen und Geschichten laufen weiter und stehen in der Übergabemappe. Rückhalt und Laune des Trainers gehen halb zur Mitte zurück, dazu kommt, was die Person mitbringt (Spielwerte). Einmal im Jahr schaut der alte Präsident vorbei. Lauf über 60 Saisons mit drei Präsidenten ohne Fehler, Spielstand danach 646 KB; Trainerkarrieren bitgleich (`tests/amtsfolge.test.js`).

- **PM-03** (`src/career/slim.js`, Schalter `SLIM.on`, an): Beim Saisonwechsel und beim Laden fällt weg, was niemand mehr liest. Rückblicke, die älter als fünf Saisons sind, behalten Schlagzeile und Texte (die Abschlusstabelle steht an der Fotowand im Museum). Je Gegner bleiben die letzten fünf Spiele, der höchste Sieg und die höchste Niederlage. Von Saisons bei früheren Vereinen bleiben Liga, Platz, Auf- und Abstieg. Im Sommer fallen die Einzelnoten der alten Saison weg. Das behebt nebenbei einen kleinen Fehler: In kleinen Ligen zählten alte Noten mit ihren alten Spieltagen zum ersten „Spieler des Monats“ der neuen Saison.
- **PM-02** (`src/career/annals.js`, Schalter `ANNALS.on`, an): Jede Chronikzeile trägt Art, Gewicht und Personen mit fester Kennung. Dazu kommen Zeilen, die bisher fehlten: Meister, Auf- und Abstieg, Legenden, Karriereende ab 50 Spielen, gehaltene und gebrochene Versprechen. Gewicht 1 verblasst nach fünf Saisons, Gewicht 2 nach 25, Gewicht 3 nie. `recall` findet Menschen über alle Vereine der Karriere. Beim Vereinswechsel bleiben Meilensteine und alles, was Menschen erlebt haben. Die Chronik zeigt „Wichtig“ oder „Alles“, das Neueste zuerst. Wer öfter vorkommt, ist antippbar.
  - **Anders als im Entwurf ([04](04_SYSTEM_ARCHITECTURE.md)):** Die alte Liste wird erweitert statt überführt. Alte Zeilen bleiben, wie sie sind, und verfallen nie; die Prüfung beim Laden (SAV-03) ist dafür nicht nötig. Der Satz wird weiter beim Ereignis geschrieben, nicht aus Werten gebaut, also in der Sprache, die gerade eingestellt ist.

**Messung zu PM-03 und PM-02** (vier Karrieren über 30 Saisons: Testspieler „klug“ ab Liga 6 und 1, „mittel“ ab Liga 9, „schlecht“ ab Liga 1; echte Ligagrößen, keine Fehler; Dateigröße, 1 KB = 1024 Byte):

| Karriere | vorher | dieselbe Karriere, abgespeckt | neue Karriere, beide Schalter an |
|---|---:|---:|---:|
| klug, Liga 6 | 535 KB | 452 KB | 426 KB |
| mittel, Liga 9 | 557 KB | 486 KB | 495 KB |
| schlecht, Liga 1 | 347 KB | 287 KB | 271 KB |
| klug, Liga 1 | 550 KB | 451 KB | 460 KB |

- Das Ziel (unter 500 KB) ist erreicht, beim größten Stand knapp. Das Museum zeigt nach dem Abspecken dasselbe wie vorher.
- Das Gedächtnis hat nach 30 Saisons 187 bis 364 Zeilen (20 bis 37 KB), davon 2,6 bis 5,3 wichtige je Saison. 44 bis 77 Menschen kommen vor, einige über 20 Saisons.
- Ausgeschaltet ist jeder Spielstand bitgleich zum Stand davor (drei Karrieren über 30 Saisons).

**Jahresüberblick ohne Wiederholungen** (Nutzerwunsch 2027-01-02, `digest` in `annals.js`, sofort wirksam, kein Schalter): Was sich in einer Saison wiederholt, steht in der Chronik in einer Zeile, etwa „… wurde dreimal Trainer des Monats“ oder „Fertig gebaut: Fanshop, Parkplatz, Biergarten“. Das gilt auch für die Chroniken früherer Vereine. Nur die Anzeige ändert sich, gespeichert bleibt jede Zeile; alte Spielstände werden darum gleich mit kürzer.

| Karriere (30 Saisons) | Zeilen vorher | Zeilen jetzt |
|---|---:|---:|
| klug, Liga 6 | 707 | 425 |
| mittel, Liga 9 | 817 | 444 |
| schlecht, Liga 1 | 462 | 342 |
| klug, Liga 1 | 446 | 327 |

Der größte Brocken waren die Angstgegner. Ab fünf Namen stehen dort nur noch drei „und … weitere“ (Spielwert).

**Messung der drei Geldteile** (112 Karrieren: je Fassung 16, Start in Liga 9 bis 12, acht Saisons, Testspieler „klug“ und „mittel“; ± = Messunsicherheit des Unterschieds zu „aus“):

| Fassung | Saisons mit leerer Kasse | Zuschuss vom Vorstand je Saison | Abwahlen je Karriere | Am Ende im Minus |
|---|---:|---:|---:|---:|
| aus (wie bisher) | 28 % | 3,5 Mio. € | 5,0 | 0 von 16 |
| Trainerlohn (`COACH_WAGE.top` 12) | 31 % (± 6) | 2,6 Mio. € | 5,4 (± 0,8) | 0 |
| Grenze (`CASH_RULE.cap` 6) | 30 % (± 4) | 1,1 Mio. € | 4,4 (± 0,5) | 4 |
| Prämien (`BOARD_BONUS.scale`) | 31 % (± 4) | 3,6 Mio. € | 4,9 (± 0,4) | 0 |
| Lohn + Prämien | 35 % (± 5) | 2,4 Mio. € | 5,6 (± 0,8) | 0 |
| Lohn + Grenze | 39 % (± 6) | 1,2 Mio. € | 5,6 (± 0,8) | 1 |
| alle drei | 45 % (± 6) | 1,2 Mio. € | 6,1 (± 0,8) | 1 |

- **Trainerlohn:** In der Regionalliga steigt er von 1 auf 4 % der Einnahmen, in der 3. Liga von 0,1 auf 2,6 %, in der 2. Liga auf 0,9 %, in der 1. Liga auf 0,25 %.
- **Grenze:** In der 1. Liga fällt der Zuschuss von 12,2 auf 3,7 Mio. € je Saison. Dafür bleibt manchmal ein Minus stehen, mit den Folgen der Regel „hart“.
- **Prämien:** In der 1. Liga im Mittel 54.000 statt 440 € je Saison. Gegen 226 Mio. € Einnahmen fällt das nicht ins Gewicht.
- Einzeln ändert keiner der Teile etwas klar. Zusammen wird Geld knapper, Abwahlen und Punktabzüge nehmen dabei nicht messbar zu. Der Testspieler verkauft keine Spieler und spart nicht; ein Mensch kann gegensteuern.

**Empfohlener Einstieg: PM-04 und PM-01 zusammen.** Kleiner Aufwand, und danach ist der Modus zum ersten Mal endlos spielbar.

## P1 – Kern

| Paket | Ausgangslage | Ziel | Braucht | Aufwand | Risiko | Fertig, wenn |
|---|---|---|---|---|---|---|
| **PM-05** Lage | Seite „Du“ zehn Bildschirme | fünf Zeilen sagen alles Wichtige | – | M | zu viele Zeilen | „Diese Woche“ höchstens 3 Bildschirme; Pachtwarnung zwei Saisons vorher |
| **PM-10** Frischer Schreibtisch | Ruhe nur fünf Wochen | Anliegen ruhen eine Saison, Texte erinnern sich | – | M (Text) | leere Wochen | kein Anliegen mehr als einmal je Saison; Anteil neuer oder veränderter Texte gemessen |
| **PM-07** Präsidium | zwei Namen ohne Meinung | drei Köpfe mit Haltung | – | M | 95 Anliegen brauchen Haltung | bei jedem Anliegen stimmt die Haltung; Treue bewegt sich in 10 Saisons über die ganze Spanne |
| **PM-08** Ruf | Abwahl ohne Folge | Angebote hängen am Ruf | – | S–M | zu hart | immer mindestens ein Angebot; Bot „schlecht“ landet tiefer und bleibt dort länger |
| **PM-09** Ketten über Jahre | Folgen nach Wochen | Folgen nach Saisons, mit Ursache | PM-02 | M + Texte | doppelte oder verlorene Folgen | alte Stände verlieren keine Fortsetzung; zehn Ketten; jede endet |
| **PM-06** Wahl | Ergebnis bindet nicht | alle drei Saisons echte Wahl | PM-07, 08, gut mit 02 | M–L | Frust durch unverdiente Niederlage | Gegner nur mit Grund; guter Bot verliert in 30 Saisons höchstens eine Wahl, schlechter mehrere |

PM-06 erledigt **ROADMAP 89 c** (Rivale im eigenen Verein).

**Stand 2027-01-02:** PM-05 (samt Unterseiten) und PM-10 sind gebaut und eingeschaltet (Nutzer-OK „Ja“ und „Schalte es an, wenn du mit dem Du fertig bist“).

- **PM-05** (`src/career/situation.js`, Schalter `DESK.situation`): höchstens fünf Zeilen oben im Büro, die zwei dringendsten auf der Startseite. `!` droht, `•` zu entscheiden, `~` läuft, `↺` wirkt nach. Jede Zeile nennt Frist oder Folge und führt zur passenden Stelle. Die Pacht meldet sich zwei Saisons vor dem Ende, der Rückhalt vor dem Antrag, Schulden mit den Wochen bis zum Punktabzug. Nur Anzeige, keine eigene Regel.
- **Unterseiten von „Du“** (`mePages` in `src/ui/clubhouse/desk.js`, Schalter `DESK.pages`): Diese Woche, Langfristig, Ich. Selten gebrauchte Karten sind eingeklappt (Trainergespräch, Beraterteam, Takt der Runden, frühere Trainer, Privatleben). Ein Sprung aus der Lage blättert zur richtigen Unterseite und klappt das Ziel auf. Kein Knopf ist verloren gegangen, nur die zwei doppelten Abkürzungen zu „Kasse & Anlage“ entfallen (`tests/duseite.test.js`).

  | Bildschirme auf dem Handy (390 × 844) | vorher | Diese Woche | Langfristig | Ich |
  |---|---:|---:|---:|---:|
  | volle Woche: zwei Anliegen, eine Runde | 9,0 | 2,9 | 2,1 | 1,5 |
  | Saisonbeginn mit Versammlung | 9,1 | 1,7 | 3,6 | 1,4 |

  Das Ziel aus [08](08_UI_UX_CONCEPT.md) (3 / 3 / 2) ist erreicht, außer in den ersten drei Wochen: Dann steht die Mitgliederversammlung mit ihren fünf Punkten unter „Langfristig“.
- **PM-10** (`DESK.fresh` in `src/career/desk.js`, zwanzig neue Anliegen in `src/career/deskmore.js`): Ein Anliegen ruht eine ganze Saison, auch über einen Vereinswechsel hinweg. Der Vorrat verteilt sich über die Spieltage, leere Wochen gehören dazu. Wer wiederkommt, sagt, was beim letzten Mal entschieden wurde und wie es ausging; nach einer Übergabe im Amt steht dort der Name des Vorgängers.

**Messung PM-10** (40 Karrieren: dieselben 20 alt und neu, Start in Liga 1 bis 12, fünf Saisons, Testspieler „klug“, „mittel“ und „schlecht“; 3.200 Wochen je Fassung):

| | alt | neu |
|---|---:|---:|
| Anliegen je Woche (ohne Geschichten) | 2,0 | 1,0 |
| davon in derselben Saison schon einmal da | 68 % | 0 % |
| Anliegen, die an das letzte Mal erinnern | 0 % | 50 % |
| leerer Schreibtisch | 0 % | 5 % |
| gar nichts zu tun (auch keine Runde, keine Presse) | 0 % | 2 % |
| Wochen mit mehr Aufgaben als freien Abenden | 70 % | 30 % |
| Rückhalt im Mittel | 63 | 68 |
| Abwahlen je Saison | 0,66 | 0,52 |
| Stimmung im Mittel | 0,58 | 0,61 |

- Der Preis für weniger Wiederholung ist Ruhe: Es kommt nur noch halb so viel auf den Tisch, und zwei Abende reichen öfter.
- Ohne die zwanzig neuen Anliegen waren es 0,6 je Woche, und in der 1. und 2. Liga blieben 44 % der Wochen leer (kleiner Vorlauf mit vier Karrieren).
- Ab der zweiten Saison kennt man die meisten Anliegen schon. Mehr Neues bringen nur weitere Texte oder PM-06 und PM-07.
- Vier Läufe über 15 Saisons: Das häufigste Anliegen kam höchstens 15-mal (einmal je Saison), vorher 62- bis 98-mal. Verschiedene Anliegen je Karriere: 61 bis 75 statt 36 bis 67.

**Stand 2027-01-02, Schritt 4** (Nutzerauftrag „4 bis 6, dann neue Version, dann weiter mit 7 und 8“): PM-07 und PM-08 sind gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“).

- **PM-07** (`src/career/cabinet.js`, Schalter `DESK.cabinet`): Die Kasse kommt als drittes Amt dazu (Anliegen ein Zehntel billiger oder zwei neue Leute im Förderverein je Saison). Jeder im Präsidium hat Gesicht, Alter, einen Wunsch (Jugend, Geld, Erfolg, Zusammenhalt, Tradition) und eine Art (still, direkt, schnell beleidigt, diplomatisch). Unter jeder Antwort am Schreibtisch steht vorher, wer dafür oder dagegen ist und warum. Folgen bringt Treue, Überstimmen kostet sie. Unter 25 legt jemand das Amt nieder, ab 75 nimmt er im Monat ein Anliegen ab: auf Knopfdruck oder von selbst, wenn es liegen bleibt, ohne freien Abend, aber nach eigenem Kopf. Geschichten bleiben beim Präsidenten. Wer sich bewährt hat, tritt nach seiner Amtszeit wieder an.
  - **Anders als im Entwurf ([04](04_SYSTEM_ARCHITECTURE.md)):** Die Haltung wird nicht aus dem Bereich abgeleitet, sondern gemessen. `scripts/haltungen.mjs` probiert jede Antwort an 14 Vereinen aus und schreibt nach `src/career/deskviews.js`, was sie im Schnitt bewirkt (Geld, Jugend, Mannschaft, Umfeld, Tradition). Darum stimmt die Meinung auch dort, wo das Bauchgefühl täuscht. Ein Test rechnet die Tabelle nach; wer ein Anliegen ändert, lässt das Skript neu laufen.
- **PM-08** (`src/career/standing.js`, Schalter `DESK.standing`): eine Zahl von 0 bis 100 und höchstens drei Beinamen, beides geht mit, wenn man den Verein wechselt. Den Ruf bewegen gehaltene und gebrochene Zusagen, Saisonziel, Auf- und Abstieg, volle oder leere Kasse, Entlassungen, große Bauten und Abwahlen. Je höher er steht, desto weniger hebt ihn noch etwas und desto tiefer fällt er. Nach einer Abwahl rufen drei, zwei, ein oder kein Verein der eigenen Liga an und immer einer aus der Liga darunter.
  - **Anders als im Entwurf:** „Gescheitert“ heißt, wer in fünf Saisons zweimal abgewählt wird, nicht für immer. Beim zweiten Mal in derselben Saison ruft auch aus der eigenen Liga noch jemand an, sonst fiele man in einem Jahr zwei Ligen.
- **Nebenbei behoben (sofort wirksam):** Wer genau nach dem letzten Spieltag entlassen wurde, sah auch ein Angebot aus der Liga darunter, das sich nicht annehmen ließ. Es steht jetzt nicht mehr da; die Angebote der eigenen Liga gelten wie bisher.

**Messung** (Testspieler, echte Ligagrößen, keine Fehler):

| Präsidium, 10 Saisons ab Liga 3 | überstimmt es immer | folgt ihm immer |
|---|---:|---:|
| Treue, kleinster und größter Wert | 19 – 62 | 48 – 100 |
| Rücktritte und verlorene Ämter | 20 Leute für 3 Ämter | 9 Leute für 3 Ämter |

| Ruf | Testspieler „klug“ (Liga 6, 7 Saisons) | „mittel“ (Liga 8, 8 Saisons) | „schlecht“ (Liga 7, 12 Saisons) | „schlecht“ (Liga 9, 10 Saisons) |
|---|---:|---:|---:|---:|
| Ruf je Saison | 55 – 78 | 54 – 73 | 22 – 55 | 11 – 41 |
| Liga im Schnitt, Ruf aus → an | – | – | 5,2 → 2,4 | 8,3 → 4,0 |
| Abwahlen, Ruf aus → an | 0 | 1 | 21 → 9 | 20 → 13 |

- Ziel erreicht: Der schlechte Testspieler landet tiefer und bleibt dort länger, und es ruft immer mindestens ein Verein an.
- Bei jedem der 116 Anliegen und Stationen stimmt die Haltung mit der gemessenen Wirkung überein (`tests/praesidium.test.js`).
- Ausgeschaltet ist jeder Spielstand bitgleich zum Stand davor (drei Karrieren über 30 Saisons).
- Alle Zahlen sind Spielwerte. Ob sich die Leute wie Menschen anfühlen, zeigt erst das Spielen.

**Stand 2027-01-02, Schritt 5:** PM-06 ist gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“) (`src/career/election.js`, Schalter `DESK.election`, braucht `DESK.cabinet` und `DESK.standing`).

- **Wer antritt:** nur jemand mit einem Anlass aus der laufenden Amtszeit. Sieben Anlässe: verlorene Wahl vom letzten Mal, Rücktritt oder Abwahl aus dem Präsidium, gebrochenes Versprechen, ein Publikumsliebling, der gehen musste, ein gekündigter Sponsor, zwei entlassene Trainer, zu wenig Rückhalt. Ohne Anlass reicht ein Handzeichen.
- **Ablauf:** Ansage ab der Winterpause im Jahr davor, zwei Abende Wahlkampf (Aussprache, Fürsprache aus dem Präsidium, ein Wahlversprechen), Wahl in der Mitgliederversammlung. Fünf Lager: Eltern, Alte Herren, Mannschaft, Fans, Geldgeber; wie sie stehen, sieht man vorher. Nach oben hin zählen Fans und Geldgeber mehr.
- **Danach:** Wer gewinnt, kann die Hand reichen; dann steht der Gegner für das nächste freie Amt bereit. Ein Wahlversprechen wird am Saisonende nachgeprüft: gehalten hilft es bei der nächsten Wahl, gebrochen ist es der nächste Anlass. Wer verliert, ist abgewählt, und der Ruf bestimmt die Angebote.
- **Kein doppelter Druck:** Von der Ansage bis zur Wahl gibt es keinen Misstrauensantrag.
- **Anders als im Entwurf:** Das „Jahr als normales Mitglied“ nach einer Niederlage gibt es noch nicht. Dieselbe Person tritt höchstens zweimal an.

| 30 Saisons, Testspieler | Wahlen | mit Gegner | verloren | Ergebnis gegen Gegner |
|---|---:|---:|---:|---|
| „klug“, Start in Liga 6 | 9 | 7 | 1 | 35 – 79 % |
| „klug“, Start in Liga 4 | 9 | 5 | 0 | 59 – 78 % |
| „mittel“, Start in Liga 6 | 8 | 5 | 1 | 45 – 62 % |

- Ziel erreicht: kein Gegner ohne Anlass, der gute Testspieler verliert in 30 Saisons höchstens eine Wahl. Die verlorene kam bei einem Rückhalt von 21.
- **Nicht wie geplant:** Der schlechte Testspieler verliert kaum Wahlen, weil ihn vorher der Misstrauensantrag trifft (acht Abwahlen in zwölf Saisons). Er fällt also trotzdem, nur früher.
- Zwei Abende Wahlkampf bringen 3 bis 14 Prozentpunkte.
- Ausgeschaltet ist jeder Spielstand bitgleich (drei Karrieren über 30 Saisons). Alle Zahlen sind Spielwerte; es sind drei Karrieren, keine Statistik.

**Stand 2027-01-02, Schritt 6:** PM-09 ist gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“) (`src/career/due.js` und `src/career/deskchains.js`, Schalter `DESK.chains`, braucht das Vereinsgedächtnis `ANNALS.on`).

- **Umfang:** zehn Ketten mit 59 Stationen, Deutsch und Englisch. Jede Liga hat mindestens fünf davon, jede Kette endet auf jedem Weg in höchstens fünfzehn Saisons und hinterlässt eine Zeile in der Chronik.
- **Ursache sichtbar:** Jede Station sagt, woher sie kommt („Weißt du noch? … Vor zwei Saisons hast du dich dafür entschieden: …“). Nach einer Übergabe im Präsidium steht dort der Name von damals. Der Schreibtisch nennt, worauf noch jemand zurückkommt.
- **Mit echten Folgen:** Der zu früh Entlassene trainiert wirklich einen Ligarivalen, steht am Spieltag drüben und bewirbt sich Jahre später wieder. Das Versprechen an die Eltern misst sich am gebauten Platz. Ein gebrochenes Wort und eine kalt abgewiesene Unterschriftenliste sind Anlässe bei der nächsten Wahl (damit acht statt sieben Anlässe).
- **Abstände:** höchstens eine Station oder Geschichte je Woche, höchstens fünf Ketten zugleich, danach sechs Saisons Ruhe. Ein Vereinswechsel beendet die Ketten des Vereins; nur der entlassene Trainer bleibt dir.

| 30 Saisons, Testspieler | Stationen | Ketten begonnen | verschiedene | Abstand zwischen zwei Stationen | Wahlen verloren |
|---|---:|---:|---:|---|---:|
| „klug“, Start in Liga 6 | 56 | 15 | 8 | im Schnitt 1,7, höchstens 3 Saisons | 1 von 9 |
| „klug“, Start in Liga 11 | 55 | 19 | 7 | im Schnitt 1,7, höchstens 3 Saisons | 0 von 8 |
| „mittel“, Start in Liga 6 | 62 | 22 | 8 | im Schnitt 1,8, höchstens 3 Saisons | 1 von 7 |

- In der Messung gefunden und behoben: Nach einem Vereinswechsel konnte dieselbe Kette schon im nächsten Jahr mit demselben Text beginnen. Die Ruhezeit zählt jetzt ab dem ersten Tag.
- **Nicht gemessen:** Der zu früh Entlassene und die Unterschriftenliste kamen in den Läufen nicht vor, weil die Testspieler niemanden entlassen und keinen Preis erhöhen. Beide Ketten sind über Tests abgedeckt.
- Ausgeschaltet ist jeder Spielstand bitgleich (drei Karrieren über 30 Saisons). Alle Zahlen sind Spielwerte; es sind drei Karrieren, keine Statistik.

## P2 – Tiefe

| Paket | Ausgangslage | Ziel | Braucht | Aufwand | Risiko | Fertig, wenn |
|---|---|---|---|---|---|---|
| **PM-12** Jahresrechnung, Mitglieder | 60 Buchungen, feste Mitgliederzahl | Geld über Jahre, Mitglieder reagieren | – | M | Startphase wird ärmer | Kasse der ersten fünf Saisons innerhalb von ±5 % |
| **PM-11** Sanierung | Gebäude altern nie | Zustand, Sanierung, Schaden | PM-05, 12 | M | Lizenz plötzlich weg | Überschuss in Liga 7 und 8 sinkt von gut der Hälfte auf 15 bis 30 %; keine Pleite beim mittleren Bot |
| **PM-15** Vom Kind ins Amt | Stufen einzeln da | derselbe Mensch durchläuft sie | PM-02, 07 | M | Karteileichen | in 30 Saisons mindestens zwei Amtsträger aus eigener Jugend |
| **PM-16** Vermächtnis | eine Zeile je Ära | Bilanz, Beiname, Andenken | PM-01, 02, 12 | M | Lobhudelei | jede Bilanz stimmt mit den Daten überein; zehn verschiedene Beinamen kommen vor |
| **PM-13** Trainerlaufbahnen | verschwinden nach dem Abschied | tauchen wieder auf | PM-02 | M–L | wirkt auf Ergebnisse | Torschnitt und Verteilung wie vorher (Messung mit `scripts/qa-regress.mjs`) |
| **PM-14** Lebendige Vereine | kein Geld, kein Präsident | Zustand und Präsident | PM-13 | L | teuer, unsichtbar | höchstens 50 ms je Saison mehr; je Saison mindestens zwei Nachrichten mit Grund |

PM-14 erledigt den zweiten Teil von **ROADMAP 89 c** (Präsidenten anderer Vereine).

**Stand 2027-01-02, Schritt 7** (Nutzerauftrag „dann weiter mit 7 und 8“): PM-12 und PM-11 sind gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Alles einschalten“).

- **Jahresrechnung** (`src/career/books.js`, `BOOKS.on`): Einnahmen und Ausgaben je Saison nach Posten, im Vergleich zum Vorjahr und über bis zu zehn Jahre. Nur Anzeige.
- **Mitglieder** (`src/career/members.js`, `SWING.on` in `etat.js`): Die Zahl der Mitglieder schwankt um höchstens 30 %, mit Grund (Erfolg, Beitrag, Jugend, Stimmung). Die Vereinsseite nennt ihn.
- **Erhalt und Sanierung** (`src/career/wear.js`, `WEAR.on`): Gebäude halten 8 bis 15 Saisons. Marodes wirkt halb, einmal je Saison kann etwas kaputtgehen und drei Wochen gesperrt sein. Jede Saison
  gibt es ein Thema: Handwerker (ein Viertel des Baupreises) oder Eigenarbeit (billiger, hält halb so lange). Die Zulassung für die Liga bleibt davon unberührt.
- **Vorstandshilfe begrenzen** war schon erledigt (`CASH_RULE.cap`, eingeschaltet 2027-01-02). Dafür kam kein neuer Code dazu.

| Gemessen (vier Testkarrieren, je 24 Saisons) | ohne Sanierung | mit Sanierung | Ziel |
|---|---:|---:|---|
| Überschuss in Liga 7 | 29 % | 25 % | 15 bis 30 %, erreicht |
| Überschuss in Liga 8 | 42 % | 38 % | 15 bis 30 %, **nicht erreicht** |
| kleinster Kassenstand des mittleren Testspielers | −19.553 € | 0 € | keine Pleite, erreicht |
| Einnahmen der ersten fünf Saisons, Mitglieder an (zwei Karrieren über 12 Saisons) | – | +3,8 % und +2,4 % | höchstens ±5 %, erreicht |

- Die Sanierungen kosten im Schnitt 1.000 bis 15.000 € je Saison. Das reicht in Liga 8 nicht, um den Überschuss bis zum Ziel zu drücken. Höhere Preise wären leicht einzustellen, aber kaum zu begründen.
  In den Ligen 5 bis 8 fehlt ein anderer echter Posten: Aufwandsentschädigungen für die Spieler. Das wäre ein eigener Punkt für den Nutzer.
- Der Überschuss ohne Sanierung ist schon kleiner als bei der Prüfung (damals gut die Hälfte), weil Trainerlohn, Prämien und die Zuschussgrenze inzwischen eingeschaltet sind.
- Alle Zahlen sind Spielwerte; es sind vier Karrieren, keine Statistik.

**Stand 2027-01-02, Schritt 8:** PM-15 und PM-16 sind gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Alles einschalten“).

- **Vom Kind ins Amt** (`src/career/known.js`, `KNOWN.on`, braucht `DESK.cabinet`): Für jedes freie Amt tritt zuerst jemand an, der hier gespielt hat, am liebsten ein Kind aus der eigenen Jugend.
  Die Person bleibt dieselbe, mit Gesicht und Spielen für den Verein, vom Kader übers Amt bis zur Nachfolge im Präsidium. Wer noch spielt, kann nur die Jugend leiten, und nur bis zur Oberliga.
- **Vermächtnis** (`src/career/balance.js`, `BALANCE.on`): Beim Abschied aus dem Präsidium stehen in der Chronik fünf Sätze (Sport, Bauten, Jugend, Geld, Wort), ein Name aus den Taten
  („Der Bauhelm“, „Das leere Versprechen“) und was bleibt: ein Schild am Gebäude, ein Jugendturnier, ein Bild. Wer abgewählt wird, bekommt die Bilanz bei den früheren Vereinen; sein Bild hängt etwas schief.
- **Nebenbei behoben:** Wer nach dem letzten Spieltag als Meister ging, bekam diesen Titel in der Reihe der Trainer und Präsidenten nicht angerechnet.

| 30 Saisons, Testspieler | Ehemalige im Amt | davon aus eigener Jugend | Bilanzen |
|---|---:|---:|---|
| „klug“, Start in Liga 5 | 18 | 3 | „Die ruhige Hand“ |
| „mittel“, Start in Liga 5 | 13 | 2 | „Der Fahrstuhl“, „Die eiserne Kasse“, „Das leere Versprechen“ |
| „mittel“, Start in Liga 6 | 17 | 4 | „Das Herz der Jugend“ |
| „klug“, Start in Liga 7, mehrere Vereine | 9 | 1 | zweimal „Der Bauhelm“, „Der kurze Besuch“ |

- Ziel „mindestens zwei Amtsträger aus eigener Jugend“: in drei von vier Karrieren erreicht. Wer oft den Verein wechselt, hat dort noch keine eigenen Kinder großgezogen.
- Beinamen: Vierzehn gibt es. In acht Karrieren kamen acht davon vor, bei den langen Amtszeiten (ab 16 Saisons) hieß fast jede anders. Die Schwellen wachsen mit der Amtszeit,
  sonst hieße nach zwanzig Jahren jeder „Der Bauhelm“. Wer oft abgewählt wird, sammelt vor allem „Der kurze Besuch“.
- Ausgeschaltet sind drei Karrieren über 30 Saisons bitgleich zu vorher, bis auf den behobenen Titel (einmal acht statt sieben Meisterschaften in der Ära und in der Chronikzeile dazu).
- Alle Zahlen sind Spielwerte; es sind einzelne Karrieren, keine Statistik.

## P3 – Glanz

| Paket | Braucht | Aufwand | Fertig, wenn |
|---|---|---|---|
| **PM-19** Drei Krisen | PM-07, 09, 11, 12 | M–L | jede Krise hat Vorzeichen, drei Auswege und ein Ende; höchstens eine in drei Saisons |
| **PM-18** Familien | PM-02 | S–M | Töchter und Brüder kommen vor, nie dieselben Namen zugleich |
| **PM-17** Spiele mit Anlass | PM-02 | M | Legendenspiel in 3D mit mindestens sieben Ehemaligen |
| **PM-20** Vereins-DNA | PM-02, 12 | M | Bots mit verschiedenem Stil bekommen verschiedenen Ruf |

## Abhängigkeiten

```mermaid
flowchart LR
  SAV[SAV-03<br/>Prüfung beim Laden] --> P02
  P04[PM-04 Fehler] --> P12
  P03[PM-03 Schlank] --> P02[PM-02 Gedächtnis]
  P01[PM-01 Nachfolge] --> P16[PM-16 Vermächtnis]
  P02 --> P09[PM-09 Ketten]
  P02 --> P15[PM-15 Kind ins Amt]
  P02 --> P16
  P02 --> P13[PM-13 Trainer]
  P02 --> P17[PM-17 Anlass] & P18[PM-18 Familien] & P20[PM-20 DNA]
  P07[PM-07 Präsidium] --> P06[PM-06 Wahl]
  P08[PM-08 Ruf] --> P06
  P02 -.-> P06
  P07 --> P15
  P05[PM-05 Lage] --> P11[PM-11 Sanierung]
  P12[PM-12 Rechnung] --> P11 & P16 & P20
  P13 --> P14[PM-14 Vereine]
  P09 & P07 & P11 & P12 --> P19[PM-19 Krisen]
  P10[PM-10 Schreibtisch]
```

## Vorschlag für die Reihenfolge

| Schritt | Pakete | Warum jetzt |
|---:|---|---|
| 1 | PM-04 + PM-01 | der größte Bruch, kleinster Aufwand |
| 2 | PM-05 + PM-10 | sofort spürbar, ohne neue Daten |
| 3 | PM-03 + PM-02 | Grundlage für alles Erinnern |
| 4 | PM-07 + PM-08 | Menschen und Ruf (gebaut, an) |
| 5 | PM-06 | die Wahl, der Höhepunkt des Kerns |
| 6 | PM-09 mit zehn Ketten | Entscheidungen kommen zurück |
| 7 | PM-12 + PM-11 | Geld bekommt eine Aufgabe |
| 8 | PM-15 + PM-16 | das Vermächtnis |
| 9 | PM-13 + PM-14 | die Welt lebt |
| 10 | PM-17 bis PM-20 | Glanz |

Nutzerauftrag 2027-01-02: Schritt 4 bis 6, dann Version 176, dann Schritt 7 und 8.

Schritt 1 bis 6 machen den Modus zu dem, was der Auftrag beschreibt. Danach kann man jederzeit aufhören, ohne dass etwas halb wirkt.

## Was mit ROADMAP 91 geteilt wird

Die Prüfung von Trainer und Spielertrainer (Punkt 91) braucht dieselbe Grundlage. Gemeinsam sind **PM-02, PM-03, PM-08, PM-09, PM-13 und PM-14**.
Sie sollten deshalb so gebaut werden, dass sie nichts vom Präsidenten voraussetzen: `c.standing` gilt für die Person, nicht für das Amt.

## Freigabe

| Frage | Meine Empfehlung |
|---|---|
| Womit anfangen? | Schritt 1 |
| Alles auf einmal? | nein, nach jedem Schritt spielen und entscheiden |
| Was weglassen, wenn es zu viel wird? | PM-14 und PM-20 |
