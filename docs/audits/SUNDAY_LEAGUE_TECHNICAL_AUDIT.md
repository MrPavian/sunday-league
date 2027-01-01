# Sunday League – Technische Prüfung des ganzen Codes

Stand: 2027-01-01, geprüft am Hauptzweig `96734b4`. Auftrag: [`AUFTRAG-CODE-AUDIT.md`](AUFTRAG-CODE-AUDIT.md), Punkt 88 der
[ROADMAP](../../ROADMAP.md).

**Bei der Prüfung wurde nichts am Spiel geändert.** Jede Behebung braucht eine eigene Freigabe, Phase für Phase; Phase 1 ist umgesetzt
(Abschnitt 9).

So ist der Bericht zu lesen:

- **Anders als im Auftrag:** Das Spiel ist in JavaScript geschrieben, nicht in TypeScript. Modul H prüft deshalb Aufbau und Gültigkeit der
  Daten. Eine Spielersteuerung gibt es nicht, es ist eine reine 3D-Simulation.
- **Belegt oder vermutet:** „Bestätigt“ heißt gemessen oder im laufenden Spiel nachgestellt. „Gelesen“ heißt am Code belegt, aber nicht
  ausgelöst. „Vermutung“ steht ausdrücklich dabei.
- **Nicht geprüft:** ein echtes Android-Gerät, iPhone und Firefox. Zeiten im Browser stammen von einem Rechner ohne Grafikkarte, auf dem
  gleichzeitig andere Messungen liefen. Sie taugen zum Vergleichen, nicht als Bildrate.
- **Aufwand:** wenn Claude es umsetzt, samt Tests und Messungen. S = bis eine Stunde, M = zwei bis vier Stunden, L = etwa ein Tag, XL =
  mehrere Tage. Grobe Schätzungen; das meiste davon ist Wartezeit auf Testläufe und Messspiele.

---

## 1. Zusammenfassung

**Gesamtzustand: gut, mit klaren Lücken beim Auffangen von Fehlern.** Der Kern (Simulation, Zufall, Zeitschritt, Tests) ist sauberer als in
vielen Projekten dieser Größe. Schwach ist, was passiert, wenn doch etwas schiefgeht: Dann friert das Spiel ein, oder ein Spielstand geht
still verloren.

| Bereich | Urteil | In einem Satz |
|---|---|---|
| Aufbau | gut, mit einer großen Ausnahme | Simulation, Darstellung und Oberfläche sind getrennt; der Karriereteil ist ein Knäuel aus 128 Dateien |
| Codequalität | ordentlich | kaum Kopien, keine Altlast-Vermerke, aber einige riesige Funktionen und 42 ausgeschaltete Schalter |
| Spielablauf | sehr gut | 96 Spiele ohne unmöglichen Zustand, 24 Spiele bitgleich wiederholt |
| Ballphysik | gut, ein bestätigter Fehler | schnelle Bälle gehen zum Teil durch Pfosten und Latte |
| KI | gut, schwer zu ändern | viele Schichten, die sich gegenseitig überschreiben; drei angezeigte Werte wirken fast nicht |
| Leistung | gut | 31 bis 36 Zeichenaufrufe, 0,2 ms je Simulationsschritt auf dem Großfeld; echtes Handy offen |
| Fehlerbehandlung | **schwach** | keine Auffangstelle, keine Meldung an den Spieler |
| Tests | viel Umfang, zwei Lücken | 2.465 Tests, aber die Hauptdatei und die Browserprüfungen laufen nicht automatisch mit |
| Sicherheit | gut, eine Lücke | keine bekannte Schwachstelle im ausgelieferten Spiel; Namen werden teils ungeschützt angezeigt |
| Auslieferung | bequem, aber ungesichert | die APK entsteht, ohne auf die Tests zu warten |

**Kein Befund ist als CRITICAL eingestuft.** Nichts davon tritt im normalen Spiel von selbst auf. Am nächsten dran ist SAV-01: Der Schaden
wäre ein kompletter Spielstand, ein Auslöser im Alltag ist aber nicht bekannt.

**Die größten Risiken:**

1. **Ein einziger Programmfehler hält das Spiel an** (STB-01), ohne Meldung. Geht beim Rechnen des Spieltags etwas schief, hängt die
   Karriere auch nach dem Neustart (STB-02).
2. **Spielstände können still verloren gehen** (SAV-01, SAV-02).
3. **Was Nutzer als Erstes sehen, prüft kein automatischer Lauf** (TST-01). Beide Fehler, die der Nutzer zuletzt selbst gefunden hat
   (Einfrieren, fehlender „Weiter“-Knopf), zeigen sich nur im Browser.
4. **Die Taktik-Schicht ist schwer zu ändern** (ARC-02, ARC-03): eine Funktion mit 331 Zeilen, in der jede Schicht die vorige überschreibt.

Befunde nach Schwere: **0 CRITICAL, 5 HIGH, 12 MEDIUM, 15 LOW, 3 INFO.**

---

## 2. Bestandsaufnahme

### Module

| Ordner | Dateien | Zeilen | Aufgabe |
|---|---|---|---|
| `src/sim` | 128 | 18.365 | Spielsimulation: Ball, Bewegung, KI, Regeln, Schiedsrichter |
| `src/career` | 152 | 34.940 | Karriere: Verein, Geld, Spieler, Ligen, Pokale, Ereignisse |
| `src/render` | 76 | 17.263 | 3D-Darstellung: Figuren, Plätze, Licht, Kamera |
| `src/ui` | 50 | 10.664 | Oberfläche: Vereinsheim, Anzeige im Spiel, Ticker |
| `src/data` | 17 | 2.526 | Namen, Berufe, Ligen, Änderungsliste |
| `src/audio`, `src/app`, `src/intel`, `src/core`, `src/input` | 24 | 3.227 | Ton, App-Ablauf, Gegneranalyse, Grundlagen, Eingabe |
| `src/main.js`, `src/style.css` und zwei weitere | 4 | 3.809 | Einstieg mit Spielschleife, Gestaltung |
| `tests` | 435 (427 Testdateien) | 43.705 | 2.465 Tests, 9.561 Prüfungen, keine übersprungen |
| `scripts` | 68, dazu 53 in Unterordnern | 6.291, dazu 5.575 | Messwerkzeuge, Langläufe, Browserprüfungen |

### Technik und Abhängigkeiten

| Zweck | Paket |
|---|---|
| 3D | three.js 0.187 |
| Android-Hülle | Capacitor 8.5 (Android 7 bis 16, `minSdk 24`, `targetSdk 36`) |
| Schrift | Pixelify Sans |
| Bauen, Testen | Vite 8.3, Vitest 5.0, Playwright (nur zum Prüfen) |

166 Pakete stehen in der Sperrdatei, alle mit Prüfsumme. Die Lizenzen (MIT, ISC, MPL-2.0, Apache-2.0, OFL und ähnliche) sind
unproblematisch.

### Wer hängt von wem ab

```
core, data ──► sim ──► career ◄──► intel
                │         │
                ▼         ▼
             render      ui
                 \       /
                  main.js ◄── app, audio, input
```

- **Sauber:** `sim` kennt nur `core` und `data`, weder three.js noch Oberfläche noch Karriere.
- **Unsauber:** `career` importiert einmal die Oberfläche (`career.js:88`), `data` einmal die Simulation (`jobs.js:8`), `audio` dreimal die
  Darstellung (`Sound.js:14–16`).
- **Ringe:** ein Ring aus 128 Dateien (127 von 152 Karrieredateien und eine aus `intel`), einer aus 12 in `sim`, zwei kleine in
  `render/player`.
- **Knotenpunkte:** `core/i18n.js` (234 Nutzer), `career/career.js` (122 Nutzer, importiert selbst 104 Dateien), `core/rng.js` (87).
- Alle Dateien unter `src` sind von `main.js` aus erreichbar, es gibt keine verwaisten.

### Ablauf eines Spiels

`main.js frame()` sammelt die vergangene Zeit und ruft `stepMatch` in festen Schritten von 1/60 s. Jeder Schritt: Eingaben und Befehle →
Taktik je Mannschaft (`ai/team.js`) → Absicht je Spieler (`ai/decide.js`, `ai/keeper.js`) → Bewegung → Ballaktionen → Ballphysik → Regeln →
Ereignisliste. Die Darstellung liest danach den Zustand und verändert ihn nicht.

---

## 3. Befunde

Die Kennung nennt den Bereich: STB Stabilität, SAV Spielstand, PHY Physik, ARC Aufbau, COD Code, GAM Spiel und KI, REN Darstellung, SEC
Sicherheit, TST Tests, BLD Auslieferung.

### Übersicht

| Nr. | Schwere | Kategorie | Kurz | Aufwand |
|---|---|---|---|---|
| STB-01 | HIGH | CONFIRMED BUG | Ein Fehler in der Spielschleife hält das Spiel dauerhaft an | S |
| STB-02 | HIGH | CONFIRMED BUG | Fehler beim Spieltag: „Spieltag läuft …“ für immer, auch nach Neustart | S |
| SAV-01 | HIGH | CONFIRMED BUG | Unlesbarer Spielstand gilt als leer und wird überschrieben | M |
| SAV-02 | HIGH | CONFIRMED BUG | Gescheitertes Speichern wird nicht gemeldet | S |
| TST-01 | HIGH | MISSING TEST | Hauptdatei und Browserprüfungen laufen nicht automatisch | M |
| SAV-03 | MEDIUM | ARCHITECTURAL RISK | Spielstände werden beim Laden und Einlesen kaum geprüft | M |
| PHY-01 | MEDIUM | CONFIRMED BUG | Schnelle Bälle gehen durch Pfosten und Latte | M |
| ARC-01 | MEDIUM | ARCHITECTURAL RISK | Ring aus 128 Dateien in der Karriere | XL |
| ARC-02 | MEDIUM | ARCHITECTURAL RISK | Taktik: 331 Zeilen, jede Schicht überschreibt die vorige | L |
| ARC-03 | MEDIUM | DEAD CODE | 42 ausgeschaltete Schalter | M |
| COD-01 | MEDIUM | CODE QUALITY ISSUE | Sehr große Funktionen | L |
| GAM-01 | MEDIUM | DESIGN IMPROVEMENT | Übersicht, Antizipation, Stellungsspiel: angezeigt, fast wirkungslos | M |
| GAM-02 | MEDIUM | DESIGN IMPROVEMENT | Gutes Passspiel bringt Ballbesitz, aber keine besseren Ergebnisse | L |
| SEC-01 | MEDIUM | SECURITY ISSUE | Namen kommen ungeschützt in die Seite | S |
| BLD-01 | MEDIUM | ARCHITECTURAL RISK | APK wird veröffentlicht, ohne auf Tests zu warten | S |
| BLD-02 | MEDIUM | DESIGN IMPROVEMENT | Keine automatische Codeprüfung | S |
| TST-02 | MEDIUM | MISSING TEST | Torrahmen bei hohem Tempo und kaputte Spielstände ohne Test | S |
| PHY-02 | LOW | DESIGN IMPROVEMENT | Tor zählt, sobald die Ballmitte über der Linie ist | S |
| PHY-03 | LOW | CONFIRMED BUG | Ball springt dem Torwart beim Fangen bis zu 2 m in die Hände | M |
| GAM-03 | LOW | DESIGN IMPROVEMENT | Unruhiges Laufen auf kleinen Plätzen | M |
| COD-02 | LOW | DEAD CODE | Reste der Spielersteuerung | M |
| COD-03 | LOW | DEAD CODE | 23 ungenutzte Exporte, 39 ungenutzte Importe | S |
| COD-04 | LOW | DUPLICATION | Wenige doppelte Stellen, eine davon heikel | S |
| COD-05 | LOW | CONFIRMED BUG | „Anschreien“ gibt eine Stärke mit, die niemand liest | S |
| COD-06 | LOW | CODE QUALITY ISSUE | Fehler in Ereignissen werden verschluckt | S |
| COD-07 | LOW | CODE QUALITY ISSUE | Gestaltung in einer Datei mit 136 doppelten Regeln | M |
| ARC-04 | LOW | ARCHITECTURAL RISK | Fünf Importe gegen die Schichtung | S |
| ARC-05 | LOW | ARCHITECTURAL RISK | Ereignisliste leert sich nicht selbst; Voreinstellung „mit Mensch“ | S |
| REN-01 | LOW | PERFORMANCE ISSUE | Rund 0,7 MB kurzlebige Daten je Bild auf dem Großfeld | M |
| SEC-02 | LOW | SECURITY ISSUE | 13 gemeldete Schwachstellen in Entwicklerwerkzeugen | S |
| BLD-03 | LOW | PERFORMANCE ISSUE | Offline-Speicher im Browser wächst mit jeder Version | S |
| BLD-04 | LOW | DESIGN IMPROVEMENT | Tests laufen auf dem Hauptzweig doppelt | S |
| REN-02 | INFO | DESIGN IMPROVEMENT | Kein Hinweis, wenn die Grafik kurz ausfällt | S |
| SEC-03 | INFO | SECURITY ISSUE | Keine Inhaltsrichtlinie, Bausteine des Ablaufs nicht festgenagelt | S |
| BLD-05 | INFO | CODE QUALITY ISSUE | Versionsnummern passen nicht zusammen | S |

### Stabilität

#### STB-01 · Ein Fehler in der Spielschleife hält das Spiel dauerhaft an

**HIGH · CONFIRMED BUG · im Browser nachgestellt · Aufwand S**

- **Dateien, Funktion:** `src/main.js:605–821`, `frame()`
- **Was:** Die Schleife bestellt das nächste Bild erst in ihrer letzten Zeile (`main.js:818`). Wirft irgendetwas davor einen Fehler, wird
  nie wieder ein Bild bestellt. Es gibt weder ein `try/finally` noch eine zentrale Auffangstelle (`error`, `unhandledrejection`).
- **Warum ein Problem:** Durch `frame()` laufen Simulation, Kamera, Figuren, Ton, Anzeige und Wetter. Ein Fehler in einer einzelnen
  Jubelgeste reicht, um alles anzuhalten.
- **Beleg:** Einen Fehler einmalig ausgelöst: 34 Bilder in 1,5 s davor, **0 Bilder in 2,5 s danach**, keine Meldung auf dem Bildschirm.
  Genau so sah der Nutzerfund „Einfrieren nach Kapitänswechseln“ aus (behoben in `37ee0cb`, aber nur die Ursache, nicht das Anhalten).
- **Folgen:** Standbild. Der Spieler muss die App beenden, das laufende Spiel ist weg.
- **Lösung:** Das nächste Bild am Anfang bestellen oder in `finally`. Fehler zählen: einzelne überspringen, bei vielen in Folge eine Meldung
  mit „Spiel abbrechen und Ergebnis rechnen“ zeigen. Dazu eine zentrale Auffangstelle, die Meldung und Version festhält.
- **Abhängigkeiten, Nebenwirkungen:** Keine auf die Simulation. Wichtig: Fehler nicht nur verschlucken, sonst werden sie unsichtbar.

#### STB-02 · Fehler beim Rechnen des Spieltags: „Spieltag läuft …“ für immer

**HIGH · CONFIRMED BUG · im Browser nachgestellt · Aufwand S**

- **Dateien, Funktion:** `src/app/matchflow.js:239–250` `runRound()`, `:177–192` `runCupRound()`
- **Was:** Beide setzen `resuming = true` und zeigen den Wartehinweis. Zurückgenommen wird beides nur, wenn alles klappt.
- **Warum ein Problem:** Nach einem Fehler sperrt `resuming` jeden neuen Versuch. Beim nächsten Start ruft `openClubhouse` über
  `resumeRound` dieselbe Rechnung auf, und sie scheitert wieder.
- **Beleg:** Kader eines fremden Vereins absichtlich beschädigt, eigenes Spiel gewertet, Spiel zweimal neu gestartet. Beide Male steht
  „Spieltag läuft … die anderen Plätze melden sich gleich.“ dauerhaft da, Fehler nur in der Entwicklerkonsole (`e.squad is not iterable`).
- **Folgen:** Die Karriere ist ohne fremde Hilfe nicht mehr spielbar, obwohl nur ein fremdes Spiel nicht gerechnet werden konnte.
- **Lösung:** `try/finally` um beide Abläufe. Ein Spiel, das sich nicht rechnen lässt, mit dem vorhandenen Schnellmodell (`quickmatch.js`)
  entscheiden; gelingt auch das nicht, Meldung mit „Sicherung laden“.
- **Abhängigkeiten, Nebenwirkungen:** Sinnvoll zusammen mit SAV-03. Ein Ersatzergebnis ändert die Wiederholbarkeit nur im Fehlerfall.

### Spielstände

#### SAV-01 · Ein unlesbarer Spielstand gilt als leer und wird überschrieben

**HIGH · CONFIRMED BUG · nachgestellt · Aufwand M**

- **Dateien, Funktion:** `src/career/career.js:1809` `loadCareer()`, `:1819` `slotSummaries()`, `:1749` `rotateBackup()`,
  `src/ui/Menu.js:51` `setCareer()`
- **Was:** `loadCareer` fängt jeden Fehler ab und gibt `null` zurück. Das Menü zeigt dann „Karriere starten“, **ohne** die sonst übliche
  Rückfrage „Alter Spielstand wird überschrieben“. Startet man neu, wird der alte Stand ersetzt und zusätzlich die Sicherung gelöscht, weil
  der neue Stand eine andere Kennung trägt.
- **Warum ein Problem:** „Nicht lesbar“ und „nicht vorhanden“ sind zwei verschiedene Dinge. Das Spiel behandelt sie gleich und löscht danach
  ausgerechnet die Sicherung, die helfen würde.
- **Beleg:** Fünf Fälle nachgestellt (abgeschnittener Text, unbekannte Versionsnummer, fehlende Spieler, falsche Woche, kein eigener
  Verein): jedes Mal „leer“. Nach „Karriere starten“ sind Spielstand und Sicherung fort.
- **Folgen:** Verlust einer Karriere über viele Saisons, ohne Warnung. **Einschränkung:** Ein Auslöser im Alltag ist nicht bekannt. Im
  Master-Test ließen sich 58 alte Stände aus 10 Versionen alle laden. Denkbar sind ein Fehler beim Umstellen alter Stände (`migrateCareer`)
  oder ein Rückschritt auf eine ältere App-Version.
- **Lösung:** Drei Zustände unterscheiden: leer, lesbar, beschädigt. Bei „beschädigt“ den Rohtext unter eigenem Namen aufheben, Sicherung
  anbieten, Export der Rohdaten erlauben, niemals still überschreiben.
- **Abhängigkeiten, Nebenwirkungen:** Betrifft Menü und Spielstand-Übersicht. Alte Stände laden unverändert weiter.

#### SAV-02 · Gescheitertes Speichern wird nicht gemeldet

**HIGH · CONFIRMED BUG · im Browser nachgestellt · Aufwand S**

- **Dateien, Funktion:** `src/career/career.js:1764` `saveCareer()`, rund 30 Aufrufer (`app/matchflow.js`, `app/menus.js`, `main.js`,
  Vereinsheim)
- **Was:** `saveCareer` gibt bei vollem oder gesperrtem Speicher `false` zurück. Kein Aufrufer wertet das aus. Ist der Speicher voll, wird
  vorher noch die Sicherung geopfert; reicht auch das nicht, ist sie ebenfalls fort.
- **Warum ein Problem:** Der Spieler glaubt, gespeichert zu haben.
- **Beleg:** Im Browser beim Speichern die Antwort „Speicher voll“ vorgetäuscht, im Vereinsheim geklickt und die Seite verlassen
  (dabei speichert das Spiel): keine Meldung, kein Fehler sichtbar.
- **Folgen:** Fortschritt seit dem letzten erfolgreichen Speichern geht verloren. In der App unwahrscheinlich (ein Stand ist rund 0,1 MB
  groß), im Browser mit mehreren Seiten derselben Adresse oder im privaten Modus eher (Vermutung).
- **Lösung:** Eine gemeinsame Speicherstelle, die einmalig und deutlich meldet: „Speichern nicht möglich“, mit Knopf zum Export als Datei.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### SAV-03 · Spielstände werden beim Laden und Einlesen kaum geprüft

**MEDIUM · ARCHITECTURAL RISK · nachgestellt · Aufwand M**

- **Dateien, Funktion:** `src/career/career.js:1804` `parseCareer()`, `:988` `migrateCareer()`, `:1846` `importCareer()`
- **Was:** Geprüft werden nur Versionsnummer und „Vereine ist eine Liste“. Ergänzt wird mit „falls leer, dann …“; die Versionsnummer wurde
  nie erhöht.
- **Warum ein Problem:** In JavaScript gibt es keine Typen, die einen falschen Aufbau vorher melden. Fehler zeigen sich deshalb erst Wochen
  später an ganz anderer Stelle.
- **Beleg:** Ein Stand mit unbekannter Spielernummer oder fehlendem Spielplan lädt und bricht danach in `startWeek` ab. Fehlt der Spielplan,
  scheitert sogar die Übersicht aller Plätze (`slotSummaries`).
- **Folgen:** Aus einem kleinen Datenfehler wird STB-02, also eine festhängende Karriere.
- **Lösung:** Eine Prüffunktion für die Pflichtteile (Vereine, Kader, Spielplan, Woche, Spielerverweise). Sie läuft beim Laden, beim
  Einlesen und in Tests nach jeder Saison. Bei künftigen Umbauten Versionsnummer erhöhen, je Schritt eine kleine Umstellung.
- **Abhängigkeiten, Nebenwirkungen:** Grundlage für SAV-01 und STB-02. Darf alte, gültige Stände nicht ablehnen; die Sammlung alter Stände
  aus dem Master-Test eignet sich als Prüfung.

### Physik

#### PHY-01 · Schnelle Bälle gehen durch Pfosten und Latte

**MEDIUM · CONFIRMED BUG · gemessen · Aufwand M**

- **Dateien, Funktion:** `src/sim/ball.js:308` `collideFrame()`, aufgerufen in `stepBall()` (`:175`)
- **Was:** Geprüft wird nur, wo der Ball am **Ende** eines Schritts ist. Bei 30 m/s legt er je Schritt 0,5 m zurück, der Pfosten fängt ihn
  aber nur in einem Umkreis von 0,17 m. Die vorhandene Absicherung (`sideOf`) hilft nur, wenn der Endpunkt nah genug am Pfosten liegt.
- **Warum ein Problem:** Entschieden wird dadurch manchmal das Falsche: Tor statt Pfosten oder umgekehrt.
- **Beleg:** Gezielte Pfostenschüsse: bei 10 m/s werden alle erkannt, bei 20 m/s 89 %, bei 25 m/s 74 %, bei 30 m/s 61 %. In echten Spielen
  mit 64-mal feinerem Schritt verglichen:

  | Plätze | Spiele | Bälle am Tor | anderes Ergebnis |
  |---|---|---|---|
  | Halle, Ascheplatz | 60 | 620 | 17 (2,7 %) |
  | Sport- und Rasenplatz | 50 | 395 | 11 (2,8 %) |
  | Großfeld | 30 | 80 | 1 (1,3 %) |

  In 12 der 29 Fälle zählte ein Tor, obwohl der Rahmen getroffen war; in 5 war es umgekehrt. Die Latte ist in den gezielten Schüssen nicht
  sauber gemessen (die Flugbahn krümmt sich), in den echten Spielen schon.
- **Folgen:** Auf den kleineren Plätzen kommt auf vier Spiele ein anders gewerteter Ball am Rahmen; 17-mal in 110 Spielen ging es dabei um
  Tor oder kein Tor. Sichtbar als Ball, der durch den Pfosten geht.
- **Lösung:** Den Weg des Balls im Schritt gegen die drei Stangen prüfen (Abstand Strecke zu Strecke) und am ersten Berührpunkt abprallen
  lassen.
- **Abhängigkeiten, Nebenwirkungen:** **Ändert Spielausgänge.** Die Vergleichsspiele (golden) müssten mit Freigabe erneuert werden. Die Zahl
  der Tore sinkt rechnerisch leicht (netto rund 7 Tore auf 140 Spiele, also etwa 0,05 je Spiel); nachmessen, ob die Verteilung bleibt.

#### PHY-02 · Ein Tor zählt, sobald die Ballmitte über der Linie ist

**LOW · DESIGN IMPROVEMENT · gelesen · Aufwand S**

- **Dateien, Funktion:** `src/sim/ball.js:177–190`, `stepBall()`
- **Was:** Für das Tor zählt die Ballmitte, für das Aus der ganze Ball (Linie plus Ballradius).
- **Warum ein Problem:** Regel 10 verlangt den ganzen Ball hinter der Linie. Zwei Regeln im selben Codeblock widersprechen sich.
- **Beleg:** `pos.x >= hl` gegen `Math.abs(pos.x) > hl + BALL_RADIUS`.
- **Folgen:** Selten; Bälle, die auf der Linie geklärt werden, zählen um rund 11 cm zu früh. Vielleicht Absicht, im Code steht dazu nichts.
- **Lösung:** Radius auch beim Tor verlangen oder die Vereinfachung als Kommentar festhalten.
- **Abhängigkeiten, Nebenwirkungen:** Mit PHY-01 zusammen erledigen, ändert ebenfalls Ergebnisse.

#### PHY-03 · Der Ball springt dem Torwart beim Fangen in die Hände

**LOW · CONFIRMED BUG · gemessen · Aufwand M**

- **Dateien, Funktion:** `src/sim/actions.js:756` `keeperSaves()`, Ballhaltung in `src/sim/match.js` `stepMatch()`
- **Was:** Beim Fangen wird der Torwart Ballbesitzer, im nächsten Schritt sitzt der Ball in der Hand, auch wenn er noch entfernt war.
- **Warum ein Problem:** Ein unmöglicher Sprung im Zustand; alles, was den Ballweg auswertet, sieht ihn.
- **Beleg:** 11 Sprünge über 0,8 m in 18 Spielen, der größte 2,06 m in einem Schritt.
- **Folgen:** Die Darstellung zieht den Ball über 0,25 s nach (`STRIKE.catch`) und verdeckt das meist. Ob es sichtbar bleibt, ist nicht
  geprüft.
- **Lösung:** Den Ball in der Simulation über wenige Schritte zur Hand führen.
- **Abhängigkeiten, Nebenwirkungen:** Kann Abpraller und Nachschüsse leicht verschieben. Erst am Bild prüfen, ob es sich lohnt.

### Aufbau

#### ARC-01 · Die Karriere ist ein Ring aus 128 Dateien

**MEDIUM · ARCHITECTURAL RISK · gemessen · Aufwand XL**

- **Dateien, Funktion:** `src/career/career.js` (1.867 Zeilen, importiert 104 Dateien, wird von 122 importiert), fast alle Dateien in
  `src/career`, eine aus `src/intel`
- **Was:** 127 von 152 Karrieredateien hängen gegenseitig voneinander ab. `career.js` ist zugleich Datenablage, Ablaufsteuerung und
  Werkzeugkasten.
- **Warum ein Problem:** Kein Teil lässt sich einzeln verstehen, testen oder austauschen. Ladereihenfolge und Startwerte auf oberster Ebene
  sind anfällig.
- **Beleg:** Auswertung aller Importe (starke Zusammenhangskomponente mit 128 Dateien). Einzelne Dateien halten außerdem Zwischenspeicher
  auf oberster Ebene (Spielerpool in `career.js:126–130`, Worker-Liste in `bgsim.js`), die für alle geladenen Karrieren gemeinsam gelten.
- **Folgen:** Heute keine Fehler: Alle Tests laufen, das Bauen klappt. Mit jeder neuen Funktion wächst der Aufwand, sie sicher einzubauen.
- **Lösung:** In Schritten, nicht als Umbau: (1) Datenzugriffe wie `playerOf`, `humanClub`, `currentFixtures` in eine Datei ohne eigene
  Importe aus `career` ziehen. (2) Neue Funktionen nur noch über die vorhandenen Haken (`hooks.js`) anbinden. (3) Speichern und Laden
  herauslösen.
- **Abhängigkeiten, Nebenwirkungen:** Schritt 1 löst nach dem Importbild den größten Teil des Rings (Vermutung, vorher nachrechnen). Reines
  Umziehen darf keinen Zufallsstrom und keinen Spielstand ändern; die Bitgleichheit lässt sich mit den vorhandenen Werkzeugen nachweisen.

#### ARC-02 · Die Taktik ist eine Kette, in der jede Schicht die vorige überschreibt

**MEDIUM · ARCHITECTURAL RISK · gelesen · Aufwand L**

- **Dateien, Funktion:** `src/sim/ai/team.js:198` `updateTactics()` (331 Zeilen), dazu `ai/decide.js:70` `outfieldIntent()` und `:513`
  `aiDecide()`
- **Was:** Rund 20 Schichten schreiben nacheinander in dasselbe Feld `m.tactics[Spieler]`. Die letzte gewinnt. Welche Schicht einen Spieler
  gerade lenkt, steht nirgends.
- **Warum ein Problem:** Die Reihenfolge der Zeilen ist die eigentliche Regel. Eine neue Schicht kann ältere ungewollt ausschalten, ohne
  dass ein Test das meldet.
- **Beleg:** Komplexität 357 (üblich ist eine Grenze von 10 bis 20). Mehrere Messreihen der letzten Wochen endeten mit „kein Einfluss“ oder
  „Wirkung in die falsche Richtung“, etwa Gegenmittel für Konter und Mauern, Abstand zum Ballführenden und Gegner lesen.
- **Folgen:** Taktikarbeit braucht viele Messspiele und Anläufe. Das ist heute der größte Bremsklotz für bessere KI.
- **Lösung:** Jede Schicht gibt einen **Vorschlag mit Namen und Vorrang** zurück, eine Stelle entscheidet. Erst nur mitschreiben, wer
  gewinnt (ändert nichts am Spiel), dann schrittweise umstellen, jeder Schritt bitgleich.
- **Abhängigkeiten, Nebenwirkungen:** Vorher ARC-03, sonst werden tote Schichten mit umgebaut. Das Mitschreiben hilft sofort bei der
  Fehlersuche.

#### ARC-03 · 42 ausgeschaltete Schalter

**MEDIUM · DEAD CODE · gezählt · Aufwand M**

- **Dateien, Funktion:** 42 Schalter mit `on: false`, darunter 15 Dateien in `src/sim`, die ganz oder überwiegend dahinter liegen (`attack`,
  `block`, `comeback`, `crosswait`, `deepblock`, `leadplay`, `linedrop`, `mentalfatigue`, `midrun`, `mind`, `perception`, `readopp`,
  `space`, `tiredshape`, `transition`; zusammen 517 Zeilen), dazu Zweige in `ai/team.js`, `ai/decide.js`, `actions.js`
- **Was:** 132 Schalter sind an, 42 aus. Weitere 73 Einstellungen enthalten einzelne ausgeschaltete Teile.
- **Warum ein Problem:** Jeder Leser muss prüfen, was wirklich läuft. 14 Testdateien prüfen Dinge, die kein Spieler je sieht.
- **Beleg:** Zählung über alle Dateien. Schon `AUDIT-REALISM-2.0.md` nannte das am 2026-12-22 als Schuld Nummer 1 (43 aus); seither kaum
  verändert.
- **Folgen:** Mehr Aufwand bei jeder Änderung, längere Tests, Gefahr, auf Ausgeschaltetes aufzubauen.
- **Lösung:** Eine Liste mit drei Spalten (löschen, behalten mit Grund, noch messen). Danach löschen; die Messberichte in `docs` bleiben.
- **Abhängigkeiten, Nebenwirkungen:** Entscheidung des Nutzers, passt zu Punkt 69. Beim Löschen Bitgleichheit prüfen. Nicht blind löschen:
  `mind.js` versorgt auch die Anzeige (GAM-01), und manche Schalter werden in Messwerkzeugen benutzt.

#### ARC-04 · Fünf Importe gegen die Schichtung

**LOW · ARCHITECTURAL RISK · gelesen · Aufwand S**

- **Dateien, Funktion:** `career/career.js:88` (Wappen aus `ui/crest.js`), `data/jobs.js:8` (`bonusAttr` aus `sim/skill.js`),
  `audio/Sound.js:14–16` (drei aus `render`)
- **Was:** Untere Schichten greifen auf obere zu.
- **Warum ein Problem:** Die Karriere lädt Oberflächencode, auch in Tests und im Hintergrundrechner.
- **Beleg:** Auswertung der Importe. Sonst ist die Schichtung sauber.
- **Folgen:** Klein. Wird aber zum Vorbild, wenn es niemand verhindert.
- **Lösung:** Wappenvorgabe nach `core` oder `data`, gemeinsame Ton- und Stimmungswerte nach `core`. Danach per Regel absichern (BLD-02).
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### ARC-05 · Zwei Fallen an der Schnittstelle der Simulation

**LOW · ARCHITECTURAL RISK · gelesen · Aufwand S**

- **Dateien, Funktion:** `src/sim/match.js:97` `createMatch()`, `:190` `stepMatch()`
- **Was:** (1) `m.events` wird von der Simulation nie geleert, das muss jeder Aufrufer selbst tun. (2) `createMatch` nimmt ohne Angabe
  `human = true` an, obwohl es keine Spielersteuerung mehr gibt.
- **Warum ein Problem:** Vergisst man es, zählt man Ereignisse mehrfach oder misst ein Spiel mit einem Spieler, den niemand lenkt.
- **Beleg:** Im Master-Test fanden sich 19 Testdateien, die nie leeren; eine davon hing dadurch am Startwert.
- **Folgen:** Falsche Messungen, kein Fehler im Spiel.
- **Lösung:** Voreinstellung auf `false`, dazu ein kleiner gemeinsamer Ablauf „Spiel bis zum Ende rechnen“, der selbst leert.
- **Abhängigkeiten, Nebenwirkungen:** Tests ohne ausdrückliche Angabe ändern ihr Ergebnis. Nur mit Freigabe.

### Code

#### COD-01 · Sehr große Funktionen

**MEDIUM · CODE QUALITY ISSUE · gemessen · Aufwand L**

- **Dateien, Funktion:** siehe Tabelle; insgesamt 15 Funktionen über 150 Zeilen und 134 mit Komplexität über 30
- **Was:**

  | Funktion | Zeilen | Komplexität |
  |---|---|---|
  | `render/MatchView.js:1302` `sync` | 404 | 359 |
  | `sim/ai/team.js:198` `updateTactics` | 331 | 357 |
  | `sim/ai/decide.js:513` `aiDecide` | 275 | 251 |
  | `sim/ai/decide.js:70` `outfieldIntent` | 159 | 233 |
  | `ui/Clubhouse.js:153` Klickbehandlung | 449 | 224 |
  | `main.js:605` `frame` | 203 | 191 |
  | Ticker-Texte, `feed` | 266 | 183 |

- **Warum ein Problem:** Niemand überblickt so viele Wege. Änderungen an einer Stelle brechen andere.
- **Beleg:** Messung mit ESLint. Der Nutzerfund „kein Weiter-Knopf als Präsident“ war ein nicht bedachter Zweig dieser Art.
- **Folgen:** Langsamere Arbeit, mehr Nachbesserung.
- **Lösung:** Nur dort teilen, wo ohnehin gearbeitet wird. Am meisten bringt die Klickbehandlung (Tabelle Aktion → Funktion, einfach und
  ungefährlich), danach `sync` (Figuren, Ball, Schiedsrichter, Effekte getrennt).
- **Abhängigkeiten, Nebenwirkungen:** Für `frame` und `sync` erst TST-01.

#### COD-02 · Reste der Spielersteuerung

**LOW · DEAD CODE · gelesen · Aufwand M**

- **Dateien, Funktion:** `sim/match.js:417–520` (`autoSwitch`, `defenceSwitch`, `humanIntent`), `sim/tricks.js:119` `humanTrick`,
  `sim/actions.js` `aimAssist`, `sim/players.js`, `sim/shootout.js:95`; die Abfrage `controlledId` kommt in 17 Dateien vor
- **Was:** Code für einen vom Nutzer gelenkten Spieler.
- **Warum ein Problem:** Im Spiel unerreichbar: `main.js showMatch` ruft für jedes Spiel mit eigener Mannschaft `enableManager` auf, und das
  setzt `controlledId = null` (`sim/coach.js:25`).
- **Beleg:** Weg aller Spielarten nachverfolgt (Liga, Pokale, Relegation, Turniere, Testspiel, Länderspiele, Ticker).
- **Folgen:** Rund 150 Zeilen und viele Abfragen, die immer gleich ausgehen.
- **Lösung:** Entfernen, in einem eigenen Schritt. Tests, die `human: true` benutzen, vorher umstellen.
- **Abhängigkeiten, Nebenwirkungen:** Bitgleichheit prüfen. `humanTeam` **bleibt**: Es steht für „eigene Mannschaft“ und wird gebraucht.

#### COD-03 · Ungenutzte Exporte, Importe und Variablen

**LOW · DEAD CODE · gemessen · Aufwand S**

- **Dateien, Funktion:** 23 Exporte ohne jede Verwendung, zum Beispiel `ui/Tutorial.js tutorialState`, `sim/referee.js judgeFoul`,
  `sim/roles.js fineRole`, `career/president.js hasCoach`, `career/europa.js isEuro, euroKind, euroClub`, `career/tiger.js` (4 Stück); dazu
  39 ungenutzte Importe, 23 ungenutzte Variablen, 14 doppelte Importzeilen
- **Was:** Übrig gebliebenes aus Umbauten. Weitere 28 Exporte benutzen nur noch Tests oder Messwerkzeuge.
- **Warum ein Problem:** Täuscht Verwendung vor.
- **Beleg:** ESLint und eine Namenssuche über `src`, `tests`, `scripts`. Zugriffe über zusammengesetzte Namen sind geprüft, keiner gefunden;
  vor dem Löschen trotzdem einzeln nachsehen.
- **Folgen:** Gering.
- **Lösung:** In einem Zug löschen, danach durch BLD-02 sauber halten.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### COD-04 · Wenige doppelte Stellen, eine davon heikel

**LOW · DUPLICATION · gemessen · Aufwand S**

- **Dateien, Funktion:** `career/career.js:1576` und `:1646` (Verletzungen herunterzählen in `finishRound` und `finishWinterBreak`),
  `career/natelim.js:36`, `tournament.js:124`, `nationalteams.js:326`, `reserve.js:74` und `u19.js:77`, `europa.js:389` und `pokal.js:320`
- **Was:** Nur 9 gleiche Blöcke ab 8 Zeilen, zusammen 89 Zeilen in 57.410. Das ist sehr wenig.
- **Warum ein Problem:** Die Verletzungsschleife gibt es zweimal. Wer sie ergänzt, muss an beide denken.
- **Beleg:** Vergleich aller Dateien Zeile für Zeile; beide Schleifen gelesen.
- **Folgen:** Nach der Winterpause könnten Verletzte irgendwann anders behandelt werden als nach einem Spieltag.
- **Lösung:** Eine gemeinsame Funktion für die Verletzungen. Den Rest lassen.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### COD-05 · „Anschreien“ gibt eine Stärke mit, die niemand liest

**LOW · CONFIRMED BUG · gelesen · Aufwand S**

- **Dateien, Funktion:** `src/sim/touchline.js:265`, `call()` in Zeile 102
- **Was:** Die Halbzeitansprache „Anschreien (Pressing)“ ruft `call('press', 1.5)` auf. `call` nimmt nur einen Wert an, die 1,5 verfällt.
- **Warum ein Problem:** Gedacht war offenbar eine stärkere Wirkung als beim normalen Zuruf (Vermutung).
- **Beleg:** `const call = (type) => (m) => shout(m, type, { force: true })`.
- **Folgen:** Die Option wirkt wie jeder andere Pressing-Zuruf.
- **Lösung:** Zahl streichen oder die Wirkung bauen und messen. Entscheidung des Nutzers.
- **Abhängigkeiten, Nebenwirkungen:** Streichen ändert nichts am Spiel.

#### COD-06 · Fehler in Ereignissen werden verschluckt

**LOW · CODE QUALITY ISSUE · gelesen · Aufwand S**

- **Dateien, Funktion:** `career/twists.js:150` `applyTwist()`, `career/tips.js`; insgesamt 69 Auffangstellen, davon 32 leer
- **Was:** Scheitert die Folge eines Ereignisses, liefert `applyTwist` einen leeren Text, als wäre nichts vorgesehen.
- **Warum ein Problem:** Ein Programmfehler ist von „keine Folge“ nicht zu unterscheiden.
- **Beleg:** Alle 69 Stellen gelesen. Die meisten leeren betreffen Einstellungen im Browserspeicher und sind in Ordnung.
- **Folgen:** Fehler bleiben unentdeckt, halb gebuchte Folgen sind möglich.
- **Lösung:** In Tests und mit `?debug` weiterwerfen, im Spiel festhalten und weiterlaufen.
- **Abhängigkeiten, Nebenwirkungen:** Nutzt die Auffangstelle aus STB-01.

#### COD-07 · Gestaltung in einer Datei

**LOW · CODE QUALITY ISSUE · gezählt · Aufwand M**

- **Dateien, Funktion:** `src/style.css` (2.340 Zeilen, 178 KB)
- **Was:** 136 Regeln stehen auf oberster Ebene mehrfach, 723 feste Farbwerte neben 875 Verweisen auf gemeinsame Farben, 98 Größenabfragen.
- **Warum ein Problem:** Die spätere Regel gewinnt. Beim Ändern sucht man die wirksame Stelle.
- **Beleg:** Zählung in der Datei. Gut: nur 9 erzwungene Regeln (`!important`) und wenige Ebenen.
- **Folgen:** Anzeigefehler auf einzelnen Bildschirmgrößen fallen leichter durch.
- **Lösung:** Nach Bereichen teilen (Vereinsheim, Spiel, Ticker, Menü), wenn dort gearbeitet wird.
- **Abhängigkeiten, Nebenwirkungen:** Reihenfolge beim Teilen erhalten, Bilder vorher und nachher vergleichen.

### Spiel und KI

#### GAM-01 · Drei angezeigte Spielerwerte bewirken fast nichts

**MEDIUM · DESIGN IMPROVEMENT · gelesen und gemessen · Aufwand M**

- **Dateien, Funktion:** `src/sim/mind.js` (`MIND.on = false`), Anzeige in `ui/clubhouse/team.js:170` und `:213`, Beschriftung in
  `ui/attrLabels.js`
- **Was:** Kader und Spielerkarte zeigen Antizipation, Übersicht und Stellungsspiel. Die zugehörige Schicht ist seit 2026-11-27 aus.
  **Übersicht wirkt an keiner Stelle im Spiel.** Antizipation und Stellungsspiel entscheiden nur noch mit, ob jemand als Abfangspieler gilt
  (`sim/profiles.js:188`).
- **Warum ein Problem:** Der Trainer entscheidet nach Werten, die nichts ändern.
- **Beleg:** Alle Lesestellen im Code geprüft. Dazu Rasenplatz, je 120 Spiele, eine Mannschaft mit 0,85, die andere mit 0,35, sonst alle
  Werte gleich:

  | Wert | Tordifferenz je Spiel (95 %) |
  |---|---|
  | Übersicht | 0,00 ± 0,23 |
  | Antizipation | −0,04 ± 0,24 |
  | Stellungsspiel | +0,02 ± 0,24 |

- **Folgen:** Kaufentscheidungen und Training wirken beliebig, sobald das jemandem auffällt.
- **Lösung:** Entweder ausblenden (S) oder wirksam machen und messen (L). Empfehlung: erst ausblenden.
- **Abhängigkeiten, Nebenwirkungen:** Ausblenden ändert keine Ergebnisse. Die Werte bleiben im Spielstand.

#### GAM-02 · Gutes Passspiel bringt Ballbesitz, aber keine messbar besseren Ergebnisse

**MEDIUM · DESIGN IMPROVEMENT · gemessen · Aufwand L**

- **Dateien, Funktion:** `src/sim/actions.js:474` `pass()` (Streuung), `src/sim/ai/decide.js:513` `aiDecide()` (Auswahl); Gewichte der
  Anzeige in `sim/generator.js:189`
- **Was:** Eine ganze Mannschaft mit Passwert 0,85 gegen eine mit 0,35 spielt 20 bis 40 % mehr Pässe, erzielt aber kein messbar besseres
  Torverhältnis.
- **Warum ein Problem:** Passen zählt in der angezeigten Stärke mit (Abwehr 30 %, Mittelfeld 10 %). Die Zahl verspricht also mehr, als das
  Spiel einlöst.
- **Beleg:**

  | Platz | Spiele | Tordifferenz (95 %) | Passquote gut gegen schwach |
  |---|---|---|---|
  | Rasenplatz | 120 | rund 0,0 ± 0,2 | 67 % gegen 63 % (24 Spiele) |
  | Großfeld | 28 | +0,1 ± 0,4, zu wenige für ein Urteil | 74 % gegen 69 % |

  Zum Vergleich, Rasenplatz, je 24 Spiele: Zweikampf +1,0 ± 0,6, Schuss +0,9 ± 0,6, Tempo +0,6 ± 0,6. Schon `BALANCING-QA-04-ATTRIBUTES.md`
  (4.000 Spiele Großfeld) fand beim Passen keine gesicherte Wirkung. Kopfball wirkt auf dem Rasenplatz ebenfalls nicht messbar (+0,1 ± 0,2,
  120 Spiele). Gemessen mit verkürzten Spielen (120 s) und sonst gleichen Werten.
- **Folgen:** Ballbesitzmannschaften und Spielmacher lohnen sich weniger, als die Anzeige nahelegt.
- **Lösung:** Erst auf dem Großfeld mit genügend Spielen bestätigen. Dann entweder die Gewichte der Anzeige angleichen oder den Nutzen guter
  Pässe stärken (Pass in den Lauf, Tempo, Verlagerung).
- **Abhängigkeiten, Nebenwirkungen:** Jede Stärkung ändert Ergebnisse. Die heutige Verteilung der Ergebnisse ist Vorgabe und muss bleiben.

#### GAM-03 · Unruhiges Laufen auf kleinen Plätzen

**LOW · DESIGN IMPROVEMENT · gemessen, Ursache offen · Aufwand M**

- **Dateien, Funktion:** vermutlich `sim/ai/support.js:348` `supportSpot()` und `sim/ai/team.js`
- **Was:** Spieler kehren innerhalb einer Sekunde zweimal um mehr als 120 Grad um.
- **Warum ein Problem:** Wirkt zappelig und kostet Kraft.
- **Beleg:** Je 1.000 halbe Sekunden und Spieler: kleine Plätze 25,5, Asche und Rasen 15,6, Großfeld 7,0. Auf dem Großfeld wurde das im
  Dezember beruhigt, auf den kleinen Plätzen nicht.
- **Folgen:** Nur Eindruck. Ob es stört, ist im 3D-Bild nicht geprüft; enge Plätze verlangen auch echte Richtungswechsel.
- **Lösung:** Am Bild ansehen, dann die Beruhigung des Großfelds auf kleinen Plätzen messen.
- **Abhängigkeiten, Nebenwirkungen:** Ändert Ergebnisse, also Schalter und Messung.

### Darstellung

#### REN-01 · Viele kurzlebige Daten je Bild

**LOW · PERFORMANCE ISSUE · gemessen · Aufwand M**

- **Dateien, Funktion:** `render/player/stride.js` (`plantFeet`, `swing`, `solve`), `render/player/poses.js:138` `locomotion`,
  `render/MatchView.js:171` `bodyLean`, `sim/actions.js:75` `movePlayer`, `sim/contact.js:20` `steer`, `sim/ai/team.js` `updateTactics`
- **Was:** Auf dem Großfeld entstehen rund 720 KB neue Daten je Bild, im Hinterhof 320 KB. Der größte Teil sind kleine Hilfsobjekte der
  Beinbewegung und der Laufsteuerung.
- **Warum ein Problem:** Der Browser muss sie laufend wegräumen; auf schwachen Handys kann das kurze Ruckler machen (Vermutung).
- **Beleg:** Speicherprofil im Browser, 6 Sekunden. Das Wegräumen kostet hier 0,2 bis 0,3 ms je Bild. Die Simulation allein legt 32 bis 71
  KB je Schritt an.
- **Folgen:** Auf dem Rechner keine. Auf dem Handy offen.
- **Lösung:** Erst Gerätetest. Ruckelt es dort, in den fünf größten Funktionen Hilfsobjekte wiederverwenden.
- **Abhängigkeiten, Nebenwirkungen:** Punkt 15 (Gerätetest). Muss bitgleich bleiben.

#### REN-02 · Kein Hinweis, wenn die Grafik kurz ausfällt

**INFO · DESIGN IMPROVEMENT · im Browser nachgestellt · Aufwand S**

- **Dateien, Funktion:** `src/main.js` `frame()`, `src/render/PixelRenderer.js`
- **Was:** Nimmt das System der App die Grafik weg, läuft das Spiel ohne Bild weiter.
- **Warum ein Problem:** Auf Android kommt das nach langem Hintergrundbetrieb vor.
- **Beleg:** Ausfall ausgelöst: Spiel läuft weiter, Bild leer, kein Hinweis. Nach der Rückkehr ist das Bild von selbst wieder da (Helligkeit
  100 vorher, 97 danach, kein Fehler).
- **Folgen:** Man verpasst Spielzeit.
- **Lösung:** Beim Ausfall anhalten, kurzer Hinweis, bei Rückkehr weiter.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

### Sicherheit

#### SEC-01 · Namen kommen ungeschützt in die Seite

**MEDIUM · SECURITY ISSUE · im Browser nachgestellt · Aufwand S**

- **Dateien, Funktion:** `ui/Hud.js:67` und `:70`, `ui/Menu.js:54`, `ui/Clubhouse.js:990`, dazu Ausgaben in `ui/clubhouse/*.js`
- **Was:** Texte werden als HTML eingesetzt. Der Schutz `esc()` ist da und wird rund 200-mal benutzt, aber nicht überall.
- **Warum ein Problem:** Enthält ein Name HTML, wird es ausgeführt statt angezeigt.
- **Beleg:** Markierungen eingesetzt und danach in der Seite gesucht. Über die **eigene Eingabe** kommen Vereinsname (überall, auch im
  Spiel) und Kürzel durch. Über eine **eingelesene Spielstand-Datei** zusätzlich Verletzung, eigener Beruf, eigener Name, Kassentext und
  Auszeichnungen.
- **Folgen:** Sich selbst kann man damit nur die Anzeige zerschießen, schon ein „<“ im Namen reicht. Mit einem fremden Spielstand könnte
  dessen Ersteller Code ausführen und Spielstände lesen. Kein Server, keine Konten, keine Zahlungsdaten: Deshalb nicht höher eingestuft.
- **Lösung:** Alle Namen und Freitexte durch `esc()` schicken, `'` mit aufnehmen. Beim Einlesen Textlängen und Zeichen prüfen (SAV-03). Dazu
  ein Test, der mit Markierungen durch alle Bereiche geht.
- **Abhängigkeiten, Nebenwirkungen:** Texte, die absichtlich HTML enthalten (Chat, Ereignisse), nicht doppelt schützen.

#### SEC-02 · Gemeldete Schwachstellen in Entwicklerwerkzeugen

**LOW · SECURITY ISSUE · gemeldet von `npm audit` · Aufwand S**

- **Dateien, Funktion:** `package-lock.json`
- **Was:** **Im ausgelieferten Spiel keine bekannte Schwachstelle.** In den Werkzeugen 13: 2 kritisch (`vite` 8.3.0–8.3.6, `cross-spawn`), 2
  hoch (`tar`, `source-map-js`), 9 mittel (unter anderem `vitest`, `uuid`).
- **Warum ein Problem:** Betrifft nur den Rechner, auf dem entwickelt oder gebaut wird. Die zwei kritischen gelten laut Meldung für Windows.
- **Beleg:** `npm audit --omit=dev`: 0; `npm audit`: 13, alle mit Behebung innerhalb derselben Hauptversion.
- **Folgen:** Gering.
- **Lösung:** `npm audit fix`, danach volle Testreihe, Bau und APK.
- **Abhängigkeiten, Nebenwirkungen:** Ändert die Sperrdatei, braucht eine Freigabe.

#### SEC-03 · Kleinere Absicherungen fehlen

**INFO · SECURITY ISSUE · gelesen · Aufwand S**

- **Dateien, Funktion:** `index.html`, `.github/workflows/*.yml`
- **Was:** Keine Inhaltsrichtlinie (CSP), die fremden Code blockieren würde. Fremde Bausteine in den Abläufen sind nur nach Versionsname
  eingebunden, nicht nach Prüfsumme; einer davon (`softprops/action-gh-release`) läuft mit Schreibrecht.
- **Warum ein Problem:** Zweite Verteidigungslinie für SEC-01 und für den Fall, dass ein Baustein übernommen wird.
- **Beleg:** Dateien gelesen.
- **Folgen:** Heute keine.
- **Lösung:** Richtlinie ergänzen und in der App prüfen, Bausteine auf Prüfsummen festlegen.
- **Abhängigkeiten, Nebenwirkungen:** Die Richtlinie kann eingebettete Stile blockieren, deshalb im Browser und in der App testen.

### Tests

#### TST-01 · Hauptdatei und Browserprüfungen laufen nicht automatisch

**HIGH · MISSING TEST · gemessen · Aufwand M**

- **Dateien, Funktion:** `src/main.js` (830 Zeilen), `src/app/matchflow.js` (474), `src/app/menus.js` (272), `ui/TitleScreen.js` (797),
  `ui/Ticker.js` (330), `ui/ShoutBar.js`, `ui/CoachCreator.js` und 12 weitere; `scripts/e2e`
- **Was:** 429 von 448 Dateien werden von Tests geladen, 19 nie. Darunter ist der ganze Ablauf von Menü, Spielstart, Spieltag und Ergebnis.
  Die Browserprüfungen decken vieles davon ab, laufen aber nur, wenn jemand sie von Hand startet.
- **Warum ein Problem:** Die letzten beiden Fehler, die der Nutzer
  selbst fand, zeigten sich nur im Browser: das Einfrieren nach Kapitänswechseln und der fehlende „Weiter“-Knopf als Präsident.
- **Beleg:** Auswertung der Importe aller Tests; die drei Abläufe enthalten keinen Aufruf von `scripts/e2e`.
- **Folgen:** Ein Fehler, der das Spiel unstartbar macht, käme bei grünen Tests auf die Webseite und in die APK.
- **Lösung:** Eine kurze Browserprüfung (Start, Spiel, Abpfiff, Weiter, Speichern, neu laden; Ziel unter fünf Minuten) als Pflichtteil im
  Ablauf. Die langen einmal täglich oder vor einer Version.
- **Abhängigkeiten, Nebenwirkungen:** Browserprüfungen können auf langsamen Rechnern an Zeitgrenzen scheitern; die kurze Fassung deshalb
  robust halten.

#### TST-02 · Zwei gefährliche Fälle ohne Test

**MEDIUM · MISSING TEST · gelesen · Aufwand S**

- **Dateien, Funktion:** `tests/ball.test.js`, `tests/savebackup.test.js`
- **Was:** Kein Test schießt mit hohem Tempo auf Pfosten und Latte. Kein Test lädt einen beschädigten Spielstand.
- **Warum ein Problem:** PHY-01 und SAV-01 konnten deshalb unbemerkt bestehen.
- **Beleg:** Testnamen und Inhalte durchsucht. `savebackup.test.js` prüft vollen Speicher nur für die Sicherung.
- **Folgen:** Auch eine Behebung könnte wieder kaputtgehen.
- **Lösung:** Beide Tests mit der jeweiligen Behebung schreiben (siehe Abschnitt 7).
- **Abhängigkeiten, Nebenwirkungen:** Ohne Behebung wären sie rot.

### Auslieferung

#### BLD-01 · Die APK wird veröffentlicht, ohne auf Tests zu warten

**MEDIUM · ARCHITECTURAL RISK · gelesen · Aufwand S**

- **Dateien, Funktion:** `.github/workflows/android.yml`
- **Was:** Jeder Stand auf dem Hauptzweig wird sofort als „neueste APK“ veröffentlicht, nach etwa drei Minuten. Die Tests brauchen rund 20
  Minuten und haben keinen Einfluss. Die Webseite wartet dagegen richtig.
- **Warum ein Problem:** Die App ist der Weg, den der Nutzer benutzt.
- **Beleg:** Der Ablauf hat keine Abhängigkeit zu den Tests; `overwrite_files: true` ersetzt die vorige APK.
- **Folgen:** Ein kaputter Stand ersetzt die letzte funktionierende APK. Bisher verhindert das nur die Gewohnheit, zuerst auf dem Testzweig
  zu prüfen.
- **Lösung:** Veröffentlichung erst nach grünen Tests, dazu die vorige APK als zweite Datei behalten.
- **Abhängigkeiten, Nebenwirkungen:** Die APK kommt etwa 20 Minuten später. Der feste Schlüssel (ROADMAP) bleibt davon unberührt; ohne ihn
  muss man vor jedem Update deinstallieren.

#### BLD-02 · Keine automatische Codeprüfung

**MEDIUM · DESIGN IMPROVEMENT · gelesen · Aufwand S**

- **Dateien, Funktion:** `package.json`, `.github/workflows/ci.yml`
- **Was:** Kein Werkzeug prüft Schreibfehler in Namen, ungenutzte Teile oder Importe gegen die Schichtung.
- **Warum ein Problem:** Bei 88.000 Zeilen JavaScript ohne Typen findet nur ein Test solche Fehler, und `main.js` hat keinen.
- **Beleg:** Probelauf mit ESLint: **0 unbekannte Namen, 0 unerreichbare Stellen, 0 doppelte Schlüssel**. Ein sehr guter Stand, der sich
  leicht festhalten lässt. Ein Probelauf mit der Typprüfung von TypeScript ergab 584 Meldungen, fast alle harmlos.
- **Folgen:** Ein Tippfehler in einem seltenen Zweig fällt erst im Spiel auf.
- **Lösung:** ESLint mit wenigen harten Regeln (unbekannte Namen, ungenutzte Importe, Importrichtung). Typprüfung später nur für Spielstand
  und `m`.
- **Abhängigkeiten, Nebenwirkungen:** Neue Entwicklerabhängigkeit, braucht eine Freigabe. Vorher COD-03, sonst startet die Prüfung rot.

#### BLD-03 · Der Offline-Speicher im Browser wächst mit jeder Version

**LOW · PERFORMANCE ISSUE · gelesen · Aufwand S**

- **Dateien, Funktion:** `public/sw.js`
- **Was:** Alte Dateien werden nie gelöscht, der Speicher heißt immer gleich (`sunday-league-v1`). Außerdem wird auch eine fehlerhafte
  Antwort als Startseite gemerkt.
- **Warum ein Problem:** Jede Version bringt neue Dateinamen mit, mindestens die 4 MB große Hauptdatei. Ein kompletter Satz sind 11,8 MB.
- **Beleg:** `caches.delete` kommt nirgends vor; `c.put(req, copy)` bei Seitenaufrufen ohne Prüfung auf Erfolg.
- **Folgen:** Nach vielen Versionen einige hundert MB (Rechnung, nicht gemessen). Räumt der Browser dann auf, kann er **auch die
  Spielstände** löschen, weil beides zur selben Adresse gehört. Die App ist nicht betroffen.
- **Lösung:** Beim Aktivieren alles löschen, was nicht zur neuen Version gehört; Startseite nur bei Erfolg merken.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### BLD-04 · Tests laufen auf dem Hauptzweig doppelt

**LOW · DESIGN IMPROVEMENT · gelesen · Aufwand S**

- **Dateien, Funktion:** `.github/workflows/ci.yml`, `pages.yml`
- **Was:** Beide Abläufe führen dieselbe volle Testreihe aus, auch wenn sich nur ein Text geändert hat.
- **Warum ein Problem:** Doppelte Wartezeit und Rechenzeit, doppelte Chance auf einen Zeitüberschreitungs-Fehler.
- **Beleg:** Beide Dateien enthalten dieselben acht Teile.
- **Folgen:** Nur Zeit.
- **Lösung:** Ein Ablauf testet, Webseite und APK warten auf ihn. Löst BLD-01 gleich mit.
- **Abhängigkeiten, Nebenwirkungen:** Keine.

#### BLD-05 · Versionsnummern passen nicht zusammen

**INFO · CODE QUALITY ISSUE · gelesen · Aufwand S**

- **Dateien, Funktion:** `package.json` (0.0.1), `src/data/changelog.js` (175), `android.yml` (0.1.*Laufnummer*)
- **Was:** Drei Zählungen für dasselbe Spiel.
- **Warum ein Problem:** Bei einer Fehlermeldung ist unklar, welcher Stand läuft.
- **Beleg:** Dateien gelesen.
- **Folgen:** Mehr Nachfragen bei Fehlern.
- **Lösung:** Beim Bauen die Kennung des Standes einsetzen und in den Einstellungen anzeigen.
- **Abhängigkeiten, Nebenwirkungen:** Hilft auch den Meldungen aus STB-01.

---

## 4. Was gut ist

Hier sollte man nichts umbauen.

| Stärke | Beleg |
|---|---|
| **Gleicher Start, gleiches Spiel** | 24 Spiele auf 8 Plätzen bitgleich: zweimal gerechnet, mit einem anderen Spiel verschränkt, aus einer Kopie mitten im Spiel fortgesetzt, in der anderen Sprache |
| **Kein unmöglicher Zustand** | 96 Spiele, 1,23 Millionen Schritte: keine kaputte Zahl, kein Spieler doppelt, immer genau ein Torwart je Team, Tore und Anzeige stimmen überein, kein Spiel bleibt hängen |
| **Fester Zeitschritt** | 60 Schritte je Sekunde unabhängig vom Bild, begrenzte Aufholzeit; Zeitraffer und langsame Geräte ändern das Ergebnis nicht |
| **Saubere Trennung** | Die Simulation kennt keine Darstellung; die Darstellung verändert die Simulation nicht |
| **Sparsames Bild** | 31 bis 36 Zeichenaufrufe und 4.000 bis 17.000 Dreiecke je Bild, auch im Stadion mit Zuschauern |
| **Schnelle Simulation** | 0,08 bis 0,21 ms je Schritt, das sind auf dem Großfeld 1,3 % der Zeit eines Bildes |
| **Kein Speicherleck gefunden** | 4 Karrierespiele: 35,8 → 39,6 MB, Zuhörer konstant 114, Texturen und Geometrien konstant; Platzwechsel ebenso. Der Master-Test fand nach 13 Spielen +6,1 MB |
| **Kleiner Spielstand** | rund 100 KB nach drei Saisons, Schreiben unter 1 ms |
| **Flottes Vereinsheim** | Bereichswechsel 2 bis 17 ms, höchstens 32 ms, obwohl jedes Mal alles neu aufgebaut wird |
| **Viele echte Tests** | 2.465 Tests, keiner übersprungen, Vergleichsspiele und Karriere-Langläufe |
| **Begründete Werte** | Physik und Regeln nennen im Code ihre Quelle oder sagen „Spielwert“ |
| **Wenig Kopien, keine Altlast-Vermerke** | 89 doppelte Zeilen in 57.410, kein einziges „TODO“ oder „FIXME“ |
| **Ausgelieferte Teile ohne bekannte Schwachstelle** | `npm audit --omit=dev`: 0 |

---

## 5. Liste der Altlasten

| Altlast | Befund | Kosten heute | Wird teurer, wenn … |
|---|---|---|---|
| Kein Auffangnetz für Fehler | STB-01, STB-02, COD-06 | hoch | neue Funktionen dazukommen |
| Spielstand ohne Prüfung | SAV-01, SAV-03 | mittel | sich der Aufbau der Daten ändert |
| Taktikkette | ARC-02 | hoch | eine weitere Schicht dazukommt |
| Ausgeschaltete Schalter | ARC-03 | mittel | darauf aufgebaut wird |
| Karriere-Ring | ARC-01 | mittel | ein weiterer Karrierebereich entsteht |
| Große Funktionen | COD-01 | mittel | `sync` oder die Klickbehandlung wächst |
| Kein Werkzeug zur Codeprüfung | BLD-02 | niedrig | mehrere Leute mitarbeiten |
| Reste der Spielersteuerung, ungenutzte Teile | COD-02, COD-03 | niedrig | kaum |

---

## 6. Liste der Leistungsrisiken

| Risiko | Stand | Gemessen hier | Auf dem Handy |
|---|---|---|---|
| Rechenzeit je Bild | 22 Spieler, Großfeld | 6,6 ms Programmcode je Bild mit 2,5 Simulationsschritten, auf einem ausgelasteten Rechner | geschätzt drei- bis fünfmal so lang; 30 Bilder je Sekunde realistisch, 60 fraglich |
| Aufräumen von Kurzzeitdaten (REN-01) | offen | 0,2 bis 0,3 ms je Bild | Ruckler möglich |
| Füllrate und Schattenkarte | offen | nicht messbar ohne Grafikkarte | hängt an der Qualitätsstufe |
| Akku und Wärme | offen | nicht messbar | Gerätetest, Punkt 15 |
| Mehr KI | genug Luft | Simulation 1,3 % eines Bildes, davon 35 % `updateTactics` | auch doppelte KI-Kosten wären tragbar |
| Spieltag rechnen | begrenzt | große Ligen nutzen das Schnellmodell | einige Sekunden Wartezeit |
| Ladezeit | gemessen 2026-12-28 | Hauptdatei 4,0 MB, übertragen 1,4 MB | Aufteilen brächte rund 0,1 s, lohnt nicht |
| Offline-Speicher (BLD-03) | wächst | 11,8 MB je Version höchstens | nur Browser |

Die Handy-Spalte ist eine **Schätzung**. Nur der Gerätetest (Punkt 15) klärt das.

---

## 7. Fehlende Tests

### Lücken

| Bereich | Heute | Lücke |
|---|---|---|
| Start, Menü, Spielablauf, Speichern | nur von Hand gestartete Browserprüfungen | TST-01 |
| Oberfläche | 39 von 50 Dateien in Tests geladen, meist einzelne Funktionen | Klickwege, Bedienung auf dem Handy |
| Beschädigte Spielstände | kein Test | TST-02 |
| Ball bei hohem Tempo | Flug, Rollen und Abprall ja, Rahmen bei hohem Tempo nein | TST-02 |
| Laufbewegung | kein Test nennt `movePlayer`; nur über ganze Spiele abgedeckt | Beschleunigung, Bremsweg, Wenden einzeln |
| Spieler-KI | Ergebnisse vieler Spiele | einzelne Entscheidungen in gestellten Lagen |
| Fehlerfälle | fast keine | Was passiert, wenn ein Teil wirft? |

Gut abgedeckt sind Regeln, Standards, Schiedsrichter, Karriere, Geld, Ligen und Pokale.

### Vorschlag je Bereich

| Bereich | So testen | Art |
|---|---|---|
| Ballphysik | Schussraster auf Pfosten, Latte, Netz bei 5 bis 35 m/s; Ergebnis gleich dem mit feinerem Schritt | schnell, je Lauf |
| Bewegung | Zeit auf 10 m, Bremsweg, Wende um 180 Grad gegen die Quellen im Code | schnell |
| Passgenauigkeit | 500 gleiche Pässe je Wert; bessere Werte treffen besser, Streuung in festen Grenzen | schnell |
| Schüsse | 500 Schüsse je Lage; Trefferquote steigt mit Wert und Nähe | schnell |
| KI-Entscheidungen | gestellte Lagen: allein vor dem Tor, freier Mitspieler, unter Druck; erwartete Wahl in mindestens x von 100 Fällen | schnell |
| Mannschaftsordnung | Abstand der Reihen und Breite mit und ohne Ball in festen Grenzen | mittel |
| Umschalten | Zeit, bis nach Ballverlust genug Spieler hinter dem Ball sind | mittel |
| Spielphasen | Übergänge als erlaubte Liste; jeder andere Übergang ist ein Fehler | schnell |
| Zusammenstöße | keine Überlappung, kein Sprung über 0,5 m, Energie nimmt nicht zu | schnell |
| Ganzes Spiel | der Prüflauf auf unmögliche Zustände aus diesem Audit, 16 Spiele je Platz | mittel, täglich mehr |
| Spielstand | nach jeder Saison speichern, prüfen, laden, vergleichen; dazu kaputte Stände | mittel |
| Oberfläche | kurzer Durchlauf im Browser (TST-01), danach Bilder ohne leere oder überlaufende Flächen | Pflicht, unter fünf Minuten |

Die Grenzwerte sollen aus Messungen am heutigen Stand kommen und brauchen eine Freigabe.

---

## 8. Vorschläge zum Aufbau

1. **Ein Auffangnetz für das ganze Spiel.** Eine Stelle nimmt Fehler aus Bildschleife, Spieltag und Ereignissen an, zeigt eine verständliche
   Meldung und hält Version, Spielkennung und letzte Befehle fest. Weil jedes Spiel aus Kennung und Befehlen exakt nachgerechnet werden
   kann, wird aus jeder Meldung ein nachstellbarer Fehler. Das ist ein Vorteil, den kaum ein Spiel hat und der hier noch ungenutzt ist.
2. **Spielstand als eigenes Bauteil.** Laden, prüfen, umstellen, sichern und speichern in einer Datei, mit den Zuständen leer, lesbar,
   beschädigt.
3. **Taktik mit Vorrang statt Reihenfolge.** Jede Schicht schlägt vor, eine Stelle entscheidet und merkt sich, warum. So lassen sich
   Wirkungen messen und neue Schichten einbauen, ohne alte zu stören (ARC-02).
4. **Karriere in Ebenen.** Unten Daten und Zugriffe, in der Mitte die Bereiche, oben der Wochenablauf. Anbindung nur über die vorhandenen
   Haken (ARC-01).
5. **Nicht empfohlen:** Umstieg auf TypeScript in einem Zug, Austausch von three.js, ein Oberflächen-Baukasten wie React, Neuschreiben der
   KI. Aufwand und Risiko stehen in keinem Verhältnis zum Nutzen. Die heutigen Messwerte sprechen klar für den vorhandenen Aufbau.

---

## 9. Plan in sechs Phasen

Jede Phase wird einzeln freigegeben. „Ändert Ergebnisse“ heißt: Schalter, Messung und eigene Freigabe; die heutige Verteilung der Ergebnisse
bleibt die Vorgabe.

### Phase 1 – Dringende Behebungen

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| STB-01 Spielschleife läuft nach Fehlern weiter, Meldung | 1 | S | gering | – | kein dauerhaftes Einfrieren mehr |
| STB-02 Spieltag hängt nicht mehr | 2 | S | gering | STB-01 | Karriere bleibt spielbar |
| SAV-02 Meldung bei gescheitertem Speichern | 3 | S | gering | – | kein stiller Verlust |
| SAV-01 Beschädigte Spielstände aufheben, Sicherung anbieten | 4 | M | mittel | – | keine verlorene Karriere |
| SEC-01 Namen schützen | 5 | S | gering | – | Anzeige bleibt heil, fremde Spielstände harmlos |
| BLD-01 und BLD-04 APK wartet auf Tests, nur ein Testlauf | 6 | S | gering | – | keine ungetestete App |

**Umgesetzt am 2027-01-01** (Freigabe des Nutzers), zusammen mit TST-01 (kurze Browserprüfung) und dem Spielstand-Teil von TST-02. Der
Befundteil oben beschreibt den Stand davor.

| Befund | Jetzt |
|---|---|
| STB-01 | `app/safety.js`: Das nächste Bild ist bestellt, bevor dieses entsteht; Ereignisse, Figuren, Anzeigen, Kamera und Zeichnen scheitern einzeln. Meldung mit Fehlerbericht als Datei, bei Dauerfehler „Neu laden“ |
| STB-02 | Ein Spiel, das sich nicht rechnen lässt, zählt 0:0 (`bgsim.js`, `onFail`). Scheitert ein Karriereschritt, gilt wieder der gespeicherte Stand, das Hauptmenü erscheint (`matchflow.js`, `guarded`) |
| SAV-01 | Ein unlesbarer Stand bleibt unter `…:beschaedigt` liegen; Hauptmenü und „Spielstände“ zeigen ihn, mit Sicherung und Datei |
| SAV-02 | Gescheitertes Speichern meldet sich, mit „Als Datei sichern“ |
| SEC-01 | Texte werden beim Eintippen und beim Laden gefiltert (`career/clean.js`), statt an rund 450 Ausgabestellen |
| BLD-01, BLD-04 | „CI“ ist der einzige Lauf; Webseite und APK folgen erst nach grünen Tests |
| TST-01 | `scripts/e2e/kurz.mjs` läuft auf GitHub bei jedem Push |
| TST-02 | `tests/auffangnetz.test.js`: fünf Arten kaputter Spielstände. Torrahmen bei hohem Tempo: offen, mit PHY-01 in Phase 3 |

### Phase 2 – Aufbau

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| SAV-03 Prüfung der Spielstände | 1 | M | mittel | SAV-01 | Fehler fallen sofort auf |
| ARC-02 Schritt 1: mitschreiben, welche Taktikschicht gewinnt | 2 | M | gering | – | Grundlage für jede KI-Arbeit |
| ARC-04, ARC-05 Importe und Voreinstellung | 3 | S | gering | – | saubere Schnittstellen |
| ARC-01 Schritt 1: Zugriffe aus `career.js` ziehen | 4 | L | mittel | BLD-02 | Ring wird kleiner |

### Phase 3 – Spiel und Simulation

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| GAM-01 wirkungslose Werte ausblenden | 1 | S | gering | – | ehrliche Anzeige |
| PHY-01 mit PHY-02 Torrahmen und Torlinie | 2 | M | ändert Ergebnisse | TST-02 | keine Bälle durch den Pfosten |
| GAM-02 Passspiel messen, Anzeige oder Wirkung angleichen | 3 | L | ändert Ergebnisse | ARC-02 Schritt 1 | Spielmacher lohnen sich |
| ARC-02 Schritt 2: Vorrang statt Reihenfolge | 4 | L | mittel | ARC-03 | KI wird änderbar |
| COD-05, GAM-03, PHY-03 | 5 | S bis M | ändert Ergebnisse | – | Feinschliff |

### Phase 4 – Leistung

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| Gerätetest (Punkt 15, durch den Nutzer) | 1 | – | – | – | entscheidet, ob der Rest nötig ist |
| BLD-03 Offline-Speicher aufräumen | 2 | S | gering | – | Spielstände im Browser sicherer |
| REN-02 Anhalten bei Grafikausfall | 3 | S | gering | – | nichts verpassen |
| REN-01 Weniger Kurzzeitdaten | 4 | M | gering | Gerätetest | nur falls es ruckelt |

### Phase 5 – Aufräumen

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| ARC-03 Liste der ausgeschalteten Schalter entscheiden, löschen | 1 | M | gering | Nutzerentscheid, Punkt 69 | weniger Ballast |
| COD-03, COD-04, COD-06 | 2 | S | gering | – | Klarheit |
| COD-02 Spielersteuerung entfernen | 3 | M | mittel | ARC-05 | einfacherer Kern |
| COD-01, COD-07 große Teile teilen | 4 | L | mittel | TST-01 | nur, wo ohnehin gearbeitet wird |

### Phase 6 – Tests und Vorbeugung

| Aufgabe | Priorität | Aufwand | Risiko | Hängt ab von | Nutzen |
|---|---|---|---|---|---|
| TST-01 Kurze Browserprüfung als Pflicht | 1 | M | gering | – | fängt die Fehler, die der Nutzer sonst findet |
| BLD-02 Automatische Codeprüfung | 2 | S | gering | COD-03 | Tippfehler fallen sofort auf |
| SEC-02, SEC-03, BLD-05 | 3 | S | gering | – | Ordnung |
| Tests aus Abschnitt 7 | 4 | L | gering | – | Sicherheit bei KI-Änderungen |

**Empfehlung zur Reihenfolge:** Phase 1 vollständig, dazu TST-01 und TST-02 vorziehen. Das sind die Punkte mit dem größten Schutz bei
kleinstem Aufwand, und keiner davon ändert ein Spielergebnis.

---

## 10. Wenn ein erfahrenes Team das Projekt morgen übernähme

**Was würden sie kritisieren?**
Dass ein einziger Fehler das ganze Spiel anhält und niemand davon erfährt. Dass die APK nicht auf Tests wartet. Dass man die Taktik nur
versteht, wenn man 331 Zeilen in der richtigen Reihenfolge liest. Dass 42 Schalter aus sind und trotzdem gepflegt werden. Und dass das Spiel
Werte anzeigt, die nichts bewirken.

**Was würden sie zuerst beheben?**
Genau Phase 1: Spielschleife, hängender Spieltag, Spielstand, Meldungen, dann die kurze Browserprüfung. Danach erst Neues.

**Worauf würden sie lieber nicht aufbauen?**

- auf `updateTactics` in der heutigen Form: keine weitere Schicht, bevor sichtbar ist, welche gewinnt
- auf ausgeschaltete Schichten (`mind`, `perception`, `space` und andere)
- auf die Werte Übersicht, Antizipation und Stellungsspiel, und mit Vorsicht auf Passen
- auf `career.js` als Sammelstelle für weitere Bereiche
- auf einen Ausbau mit Austausch von Spielständen, solange SEC-01 und SAV-03 offen sind

**Was würden sie behalten?**
Den Simulationskern, die Wiederholbarkeit, die Trennung von Spiel und Bild, die Messwerkzeuge und die Gewohnheit, jede Änderung erst zu
messen. Das ist die Grundlage, auf der sich weiterbauen lässt. Nichts in dieser Prüfung spricht für ein Neuschreiben.

---

## Anhang: Was geprüft wurde

### Module des Auftrags

| Modul | Befunde |
|---|---|
| A Aufbau | ARC-01 bis ARC-05 |
| B Code | COD-01 bis COD-07 |
| C Spielablauf | keine unmöglichen Zustände; PHY-02, COD-05 |
| D Spieler-KI | GAM-01, GAM-02, GAM-03 |
| E Team-KI | ARC-02, ARC-03 |
| F Physik | PHY-01 bis PHY-03 |
| G Darstellung | REN-01, REN-02 |
| H Daten | SAV-01, SAV-03 |
| I Fehlerbehandlung | STB-01, STB-02, SAV-02, COD-06 |
| J Tests | TST-01, TST-02 |
| K Sicherheit | SEC-01 bis SEC-03 |
| L Auslieferung | BLD-01 bis BLD-05 |

### Weitere Themen

| Thema | Ergebnis |
|---|---|
| Reihenfolge im Schritt, Ereignisse | fest und nachvollziehbar; Falle beim Leeren der Ereignisliste (ARC-05) |
| Wiederholung | Tore werden im Spiel exakt nachgerechnet; als Fehlerbericht noch nicht genutzt (Abschnitt 8) |
| Einblick im Betrieb | Messwerkzeuge für die Entwicklung sehr gut, beim Nutzer keine (STB-01) |
| Barrierefreiheit | siehe `docs/BARRIEREFREIHEIT.md`; zusätzlich: Vergrößern mit zwei Fingern ist gesperrt (`user-scalable=no` in `index.html`), Tasten sind fest |
| Andere Browser | nur Chromium geprüft; Firefox und Safari offen |
| Android | `allowBackup` ist an, Spielstände wandern also in die Android-Sicherung, das ist hier gut; einzige Berechtigung ist Internet |
| Mehr KI-Systeme | Rechenzeit reicht, der Aufbau der Taktikkette bremst (ARC-02) |

### Frühere Prüfungen, am Code nachgesehen

| Bericht | Stand heute |
|---|---|
| `AUDIT-REALISM-2.0.md`, Schuld 1 „Schalter-Wildwuchs“ | besteht weiter (ARC-03) |
| dieselbe, „First Touch“, „Zusammenstoß“, „Kamera“, „Ermüdung“ | erledigt |
| dieselbe, „Hintergrundspiele in Web-Workern“ | nur mit `?worker`; im normalen Spiel rechnet der Hauptteil nacheinander |
| `BALANCING-QA-04-ATTRIBUTES.md`, Passen und Kopfball ohne Wirkung | auf dem Rasenplatz bestätigt (GAM-02) |
| `MASTERTEST-02-ERGEBNIS.md`, Speicher und alte Spielstände | Speicher bestätigt; alte Stände nicht noch einmal geladen |

### Umfang und Werkzeuge

- **Gerechnete Spiele:** 24 für die Wiederholbarkeit, 96 für unmögliche Zustände, 140 für den Torrahmen, 18 für Ballsprünge, rund 890 für die Wirkung der Spielerwerte.
- **Code:** Auswertung aller Importe und Exporte, ESLint, Typprüfung von TypeScript, Suche nach Kopien, `npm audit`.
- **Browser:** Chromium mit dem fertigen Bau: Fehler in der Schleife, voller Speicher, Grafikausfall, Markierungen in Namen, kaputter
  Spieltag, Zeit- und Speicherprofil, 4 Karrierespiele.
- **Nicht gelaufen:** die volle Testreihe wurde für diese Prüfung nicht neu gestartet. Der geprüfte Stand `96734b4` war auf GitHub mit 29
  von 29 Prüfungen grün.
- **Grenzen:** Alle Zahlen gelten für diesen Stand. Die Werte zu Spielerwerten und Laufruhe beruhen auf wenigen Spielen je Platz und sind
  Hinweise, keine Endergebnisse.
