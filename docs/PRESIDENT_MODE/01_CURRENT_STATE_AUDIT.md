# 01 – Bestandsaufnahme

Stand: 2027-01-01, Spielstand `c3d3fca` (Hauptzweig). Geprüft wurde der Code selbst, dazu sechzehn lange Karrieren (Messweg in
[07](07_LONG_TERM_SIMULATION.md)) und die Bildschirme im Browser. Es wurde nichts am Spiel geändert.

## Kurzfassung

- Der Präsidentenmodus ist **kein Prototyp**. Büro, Trainersuche, Versammlung, Sponsoren, Ausbau, feste Runden, Presse und
  Rückhalt sind fertig, getestet und wirken aufeinander.
- **Breite ist reichlich da:** 242 Wochenereignisse, 95 Anliegen am Schreibtisch (49 davon in 14 Geschichten), 42 Ausbauten,
  24 Pressefragen mit 11 Versprechen.
- **Tiefe über die Zeit fehlt:** Nach rund zehn Saisons ist fast jedes Anliegen bekannt. Entscheidungen wirken Wochen, selten Jahre.
- **Der größte Bruch:** Wenn der Präsident aufhört, endet der Modus. Der Nachfolger wird immer Trainer (`legacy.js:290`).
- **Technisch trägt das Fundament.** Kein einziger Fehler in 480 gerechneten Saisons. Zwei Dinge wachsen aber ohne Grenze:
  Listen im Spielstand und, unterhalb der Regionalliga, die Kasse.

## Wie die Tabellen zu lesen sind

| Status | Bedeutung |
|---|---|
| vollständig | spielbar, getestet, wirkt auf andere Teile |
| teilweise | vorhanden, aber eine wichtige Folge oder Bedienung fehlt |
| nur Ereignis | kommt als Text oder Einzelereignis vor, ohne eigenes System |
| nur Konzept | steht in einem Dokument, nicht im Code |
| fehlt | nichts gefunden (Suche in `src/career` und `src/data`) |

Platzhalter oder Attrappen wurden **keine** gefunden: Jeder Knopf im Präsidentenmodus hat eine Wirkung im Code.
Qualität und Potenzial sind Einschätzungen von 1 bis 5. Dateien ohne Pfad liegen in `src/career/`.

## A – Präsidentenmodus

| System | Status | Fundstelle | Was es kann | Hängt ab von | Qualität | Probleme | Potenzial |
|---|---|---|---|---|---:|---|---:|
| Einstieg als Präsident | vollständig | `personal.js:186`, `president.js:216` | Start mit eigener Figur, erste Trainersuche | Trainerwahl | 4 | – | 3 |
| Trainer einstellen | vollständig | `president.js:96` | drei Bewerber mit Art, Ruf, Preis, Versprechen | Kasse, Liga | 4 | Lohn bleibt ab der Regionalliga auf dem Stand der Oberliga (Fund F-01) | 4 |
| Trainer arbeitet | vollständig | `president.js:354` `coachWeek` | Taktik, Ansprachen, füllt den Kader auf | Spielideen, Jugend | 4 | keine Transfers, keine Verträge; steht nirgends erklärt | 4 |
| Schreibtisch | vollständig | `desk.js`, `deskmatters.js:79` | 1 bis 3 Anliegen je Woche, 2 Abende Zeit | alles | 4 | Vorrat nach etwa 10 Saisons bekannt | 5 |
| Geschichten | vollständig | `deskstories.js`, `deskleagues.js` | 14 Ketten über 4 bis 30 Wochen | Schreibtisch | 5 | jede kommt etwa alle drei Saisons wieder, ohne sich zu erinnern | 5 |
| Mitgliederversammlung | teilweise | `assembly.js:88` | Beitrag, Versprechen, zwei Ämter, Zukunftsplan | Rückhalt, Stimmung | 3 | Ergebnis bindet nicht; Zustimmung klebt bei 98 % | 5 |
| Misstrauensantrag | vollständig | `pressure.js` `vote` | knapp: Trainer geht; deutlich: abgewählt | Ergebnisse, Ziel | 4 | danach warten immer drei Vereine, ohne Folge für den Ruf | 5 |
| Feste Runden | vollständig | `councils.js` | fünf Runden mit Wünschen, Zusagen, Vertrauen | Abende | 4 | bewusst schlank | 3 |
| Zukunftsplan | vollständig | `futureplan.js` | fünf Ziele über drei oder fünf Jahre | Versammlung | 4 | nur der letzte Plan bleibt gespeichert | 4 |
| Beraterteam | vollständig | `experts.js:49` | rechnet Optionen wirklich durch | Schreibtisch | 4 | kopiert dafür den ganzen Spielstand | 2 |
| Gespräch mit dem Trainer | vollständig | `coachtalk.js` | fünf Themen, eines je Woche | Zufriedenheit | 4 | – | 3 |
| Spieltag als Präsident | vollständig | `stand.js` | Gast auf der Tribüne, Worte zur Halbzeit | Heimspiel | 4 | nur Heimspiele | 3 |
| Presse | vollständig | `pressroom.js`, `mondaypaper` | Fragen, Versprechen, Montagsausgabe | Liga, Ergebnisse | 5 | ganz neu, noch kein Urteil aus dem Spielbetrieb | 3 |
| Amtsübergabe | teilweise | `legacy.js:160`, `:290` | ab 62 Jahren Frage nach dem Abschied, mit 80 Schluss | Familie, Kader | 2 | Nachfolger wird Trainer, nicht Präsident | 5 |
| Ruf des Präsidenten | fehlt | – | – | – | – | Abwahl ohne bleibende Folge | 5 |

**Zum Umweg bei der Nachfolge:** Wer weiter Präsident sein will, kann mit dem Nachfolger eine Saison an der Linie stehen, im Sommer
„Amt übergeben“ und dann „Trainer verpflichten – du wirst Präsident“ wählen. Das Spiel sagt das beim Abschied des Präsidenten nicht.

## B – Vereinsmanagement

| System | Status | Fundstelle | Was es kann | Hängt ab von | Qualität | Probleme | Potenzial |
|---|---|---|---|---|---:|---|---:|
| Präsidium | teilweise | `assembly.js` `OFFICES` | Vize und Jugendleiter, je zwei Arten, zwei Saisons | Versammlung | 2 | Namen ohne Meinung, Treue oder Geschichte | 5 |
| Ehrenamt | vollständig | `staff.js` | sieben Posten, auch aus dem eigenen Kader | Kader, Kasse | 4 | – | 4 |
| Kassenbuch | vollständig | `finances.js` | jede Buchung mit Grund | alles | 4 | nur die letzten 60 Buchungen, kein Jahresvergleich | 4 |
| Haushaltsplan | vollständig | `clubbudget.js`, `etat.js` | vier Posten, je drei Stufen | Liga | 4 | – | 3 |
| Leere Kasse | teilweise | `debt.js` | drei Regeln je Schwierigkeit | Rückhalt | 3 | auf „normal“ rettet der Vorstand beliebig oft (Fund F-06) | 4 |
| Sponsoren | vollständig | `sponsors.js`, `sponsormeet.js` | Verträge, Ansprechpartner, Termine, Wünsche | Erfolg, Stimmung | 5 | – | 3 |
| Ausbau | vollständig | `facilities.js:189` | 42 Ausbauten, Zuschuss, Bauzeit, Genehmigung | Pacht, Liga, Geld | 4 | Gebäude altern nie | 5 |
| Platz und Pacht | vollständig | `platz.js:208` | Zustand, Pflege, Pacht, Kauf | Wetter, Geld | 4 | die Gemeinde meldet sich erst im letzten Pachtjahr, Bauen ist schon ein Jahr früher gesperrt (F-04) | 4 |
| Mitglieder | teilweise | `etat.js:12` | feste Zahl je Liga, Beitrag einstellbar | Liga | 2 | reagiert weder auf Jugend noch auf Stimmung | 4 |
| Fans | vollständig | `attendance.js`, `tickets.js` | Zuschauer, Preise, Dauerkarten, Protest | Erfolg, Preis | 4 | – | 3 |
| Vereinsidentität | teilweise | `museum.js`, `legends.js`, `sagas.js` | Chronik, Pokale, Legenden, Fotos, Jubiläum | Zeit | 3 | kein Charakter, der sich aus Taten ergibt | 5 |

## C – Sportliches Management

| System | Status | Fundstelle | Was es kann | Hängt ab von | Qualität | Probleme | Potenzial |
|---|---|---|---|---|---:|---|---:|
| Trainer als Person | teilweise | `president.js` `c.hired` | Art, Persönlichkeit, Güte, Ruf, Laune | Erfolg, Lohn | 3 | bleibt auf dem Stand der Einstellung; nach dem Abschied nur eine Zeile in `hiredLog` | 5 |
| Kader | vollständig | `relations.js`, `captain.js`, `council.js` | Stimmung, Kapitän, Spielerrat | Ergebnisse | 5 | – | 3 |
| Transfers | vollständig | `transfers.js` | Angebote, Leihe, Ablöse, Wartefrist | Nachbarligen | 4 | – | 3 |
| Verträge | vollständig | `contracts.js` | ab der Regionalliga Laufzeit und Abfindung | Liga | 4 | – | 2 |
| Scouting | vollständig | `scouting.js` | vier Wissensstufen | Ehrenamt | 4 | – | 2 |
| Jugend | vollständig | `academy.js`, `youthteams.js`, `nlz.js`, `u19.js` | Mannschaften, Talente, Spaß, Internat | Geld, Jugendleiter | 4 | – | 4 |
| Spielerentwicklung | vollständig | `renewal.js`, `career.js` | Alterung, Ende, Nachrücker überall | Training | 4 | – | 2 |
| Wechselwunsch, Unruhe | vollständig | `unrest.js`, `poaching.js` | Streik, Abwerbung, Aussprache | Stimmung | 4 | – | 2 |

## D – Langzeitsimulation

| System | Status | Fundstelle | Was es kann | Hängt ab von | Qualität | Probleme | Potenzial |
|---|---|---|---|---|---:|---|---:|
| Saisonwechsel | vollständig | `career.js:404` | zwölf Ligen, Auf- und Abstieg, Relegation | alles | 5 | – | 2 |
| Generationen | teilweise | `generations.js` | Söhne früherer Spieler kommen in die Jugend | Ehemalige | 3 | höchstens einer im Jahr, nur Söhne | 5 |
| Legenden | vollständig | `legends.js` | ab 100 Spielen oder 50 Toren, vier Ehrungen | Einsätze | 4 | nur Spieler, nie Trainer oder Präsidenten | 4 |
| Ären | teilweise | `legacy.js:302` | Name, Jahre, Titel, Auf- und Abstiege | Amtswechsel | 2 | keine Bauten, kein Geld, keine Jugend, keine Versprechen | 5 |
| Chronik | teilweise | `sagas.js:37` | Liste aus Saison und Text | viele Stellen | 2 | nur Text; Wichtiges und Kleinkram gleich; bei Vereinswechsel weg (F-02, F-03) | 5 |
| Andere Vereine | teilweise | `pyramid.js`, `opponents.js:29` | Kader, Platzierung, Spielort | Ligen | 2 | kein Geld, kein Präsident; Trainer steht auf Lebenszeit fest | 5 |
| Lebenswege | vollständig | `health.js`, `farewell.js`, `afterwards.js` | Krankheit, Abschied, Nachlass | Alter | 4 | – | 3 |
| Ehemalige | vollständig | `memory.js`, `oldboys.js` | Wiedersehen, Alte Herren | Zeit | 4 | kein Weg ins Amt | 5 |

## E – Technische Stabilität

| Bereich | Befund | Fundstelle | Urteil |
|---|---|---|---|
| Speicherstruktur | ein Objekt je Karriere, JSON in `localStorage`, drei Plätze mit je einer Sicherung | `career.js:1716` ff. | einfach und robust |
| Datenkonsistenz | Speichern und Laden in jeder Saison, 480 Saisons ohne Fehler | eigene Läufe | gut |
| Migration | Felder werden beim Laden mit `??=` ergänzt, dazu Haken je Modul | `career.js:989`, `hooks.js` | tragfähig; alte Stände laden |
| Fehlerbehandlung | beschädigte Stände werden aufgehoben, Import kaum geprüft | SAV-03 im [Code-Audit](../audits/SUNDAY_LEAGUE_TECHNICAL_AUDIT.md) | offen seit Phase 1 |
| Leistung | Laden 2 bis 7 ms, Rechnen 1 bis 41 s je Saison **mit** allen Spielen | eigene Läufe | unkritisch |
| Abhängigkeiten | Ring aus 128 Dateien, die sich gegenseitig laden | ARC-01 im Code-Audit | bremst neue Teile, kein Spielfehler |
| Skalierbarkeit | nach 30 Saisons 429 bis 774 KB je Stand | `awards.js:43`, `coachawards.js:24`, `review.js` | wird mit drei Plätzen und Sicherungen eng (F-05) |

Zur Größe: Drei Plätze mit je einer Sicherung sind sechs Ablagen. Beim größten gemessenen Stand (805 KB) wären das rund 4,8 MB. Üblich sind etwa 5 MB je Seite.
Ist der Speicher voll, opfert das Spiel zuerst die Sicherung (`career.js:1780`). Es geht also nichts Aktuelles verloren, aber das Netz.

## Gefundene Fehler

Nur festgehalten, **nicht behoben** (Auftrag: nur Analyse). Sie stehen als PM-04 oben im [Plan](09_IMPLEMENTATION_ROADMAP.md).

| Nr. | Fund | Beleg | Wirkung | Aufwand | Stand 2027-01-02 |
|---|---|---|---|---|---|
| F-01 | Trainerlöhne steigen ab der Regionalliga nicht mehr. Die Liste geht bis Liga 12, der Griff hinein endet bei Liga 8 | `president.js:96` gegen `president.js:34` | Trainer in der Regionalliga kosten 101 bis 207 € je Woche, vorgesehen ist ein Grundwert von 547 € | klein | gebaut, Schalter `COACH_WAGE.top` aus |
| F-02 | „Die alten Wimpel hängen jetzt im Vereinsheim“ steht jedes Jahr wieder in der Chronik | `clublife.js:188` | in einer Karriere 30-mal | klein | behoben |
| F-03 | Nach einer Abwahl beginnt die Chronik von vorn; die alte geht verloren | `clubchange.js:28` `CLUB_KEYS`, `:66` | 30 Jahre Karriere, 15 Zeilen Geschichte | mittel | behoben |
| F-04 | Die Gemeinde meldet sich erst im letzten Pachtjahr. Bauen ist aber schon gesperrt, wenn weniger als drei Saisons übrig sind. Der Hinweis steht nur beim einzelnen Ausbau | `platz.js:193`, `:208`, `ui/clubhouse/club.js:575` | Wer ihn übersieht, baut kein Stadion und bekommt keine Lizenz. Mein Testspieler blieb so viermal als Meister der Oberliga sitzen, mit über einer Million € in der Kasse | klein | behoben |
| F-05 | Auszeichnungen aller Vereine, Rückblicke und Begegnungen werden nie gekürzt | `awards.js:43`, `coachawards.js:24`, `opponents.js:77` | bis zu 300 KB je Spielstand, die kaum jemand mehr ansieht | mittel | behoben bis auf die Begegnungen (22 bis 28 KB, bleiben) |
| F-06 | Der Vorstand gleicht eine leere Kasse unbegrenzt aus | `debt.js` | in einem Lauf vier Saisons lang je 266.000 bis 292.000 € | mittel | gebaut, Schalter `CASH_RULE.cap` aus |
| F-07 | Prämien des Vorstands bleiben in Profiligen winzig (20, 30 oder 80 € mal Ligastufe) | `board.js:72`, `:91`, `:95` | 960 € für ein weit übertroffenes Ziel in der 1. Liga | klein | gebaut, Schalter `BOARD_BONUS.scale` aus |

Zwei Verdachtsfälle haben sich **nicht** bestätigt: Negative Alter von Kindern im Spielstand sind Absicht (Alter bezogen auf Saison 1),
und offene Fortsetzungen am Schreibtisch überstehen den Saisonwechsel (`desk.js:167`).

## Bedienung, gemessen

Handy-Größe 390 × 844, Saison 7, echter Spielstand.

| Seite | Länge in Bildschirmen | Knöpfe | Wörter |
|---|---:|---:|---:|
| „Du“ (Büro des Präsidenten) | **10,0** | 89 | 1.018 |
| Kasse | 6,4 | – | – |
| Vereinsleben und Museum | 5,0 | 22 | – |
| Startseite | 3,2 | 40 | – |

Auf der Startseite verraten nur ein Satz und eine Zahl am Reiter, dass im Büro etwas liegt (`ui/clubhouse/desk.js:30`, `:46`).
Was langfristig läuft (Plan, Versprechen, Pacht, Amtszeit), steht verstreut. Ausarbeitung: [08](08_UI_UX_CONCEPT.md).

## Zwei Wege für dasselbe

| Aufgabe | Weg 1 | Weg 2 | Empfehlung |
|---|---|---|---|
| Spätere Folge vormerken | `afterwards.js:37` mit `c.later` (Saison und Runde) | `deskstories.js:16` mit `c.desk.due` (Wochen) | zusammenlegen (PM-09) |
| Trainer der Gegner | `opponents.js:29` `coachOf` (Name aus dem Vereinsnamen) | `coachawards.js:19` `c.cpuCoaches` (eigener Name) | eine Quelle; heute kann derselbe Verein zwei Trainer haben (PM-13) |
| Frühere Chefs | `legacy.eras` | `legacy.hiredLog`, `c.pastClubs` | im Vereinsgedächtnis verbinden (PM-02) |

## Systemlandkarte

```mermaid
flowchart LR
  subgraph Büro
    D[Schreibtisch] --- G[14 Geschichten]
    R[Feste Runden]
    V[Versammlung] --> Z[Zukunftsplan]
    P[Presse]
    X[Beraterteam] -. rechnet voraus .-> D
  end
  subgraph Verein
    K[(Kasse)]
    A[Ausbau] --> L[Platz und Pacht]
    S[Sponsoren]
    E[Ehrenamt]
    J[Jugend]
  end
  subgraph Mannschaft
    T[Eingestellter Trainer] --> M[Kader] --> E1[Ergebnis]
  end
  subgraph Zeit
    N[Generationen]
    H[Chronik, Museum, Ären]
    W[Amtsübergabe]
  end
  D --> K & J & S
  R --> K & S
  V --> RH{Rückhalt}
  P --> RH
  E1 --> RH
  E1 --> S & K
  K --> A & T
  A --> J & M
  J --> M --> N --> J
  RH -- zu niedrig --> AB[Abwahl] --> NV[neuer Verein]
  W -- heute --> TR[Nachfolger wird Trainer]
  D -. nur Text .-> H
  N -. nur Text .-> H
  classDef luecke stroke-dasharray:5 5,stroke:#c0392b
  class H,W,TR,NV luecke
```

Rot gestrichelt: Dort reißt der Faden heute ab. Alles andere ist verbunden.

## Tests, die es schon gibt

`president`, `presidentui`, `startpraesident`, `schreibtisch`, `geschichten`, `termine`, `presserunde`, `montagsausgabe`, `pressure`, `clubchange`,
`legacy`, `generations`, `legends`, `sagas`, `rivals`, `coachrival`, `debt`, `etat`, `facilities`, `platz`, `longrun`, `renewal` und `savebackup` (je `tests/<name>.test.js`).
Nicht abgedeckt ist ein Lauf über 20 und mehr Saisons **als Präsident** samt Amtsübergabe. Vorschlag dazu in [10](10_QA_AND_TEST_STRATEGY.md).
