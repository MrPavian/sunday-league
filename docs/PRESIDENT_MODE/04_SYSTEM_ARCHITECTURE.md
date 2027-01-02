# 04 – Technische Architektur

Wie die Pakete aus [03](03_GAMEPLAY_SYSTEMS.md) in den vorhandenen Code passen. Die Datenmodelle sind **Vorschläge**, kein Code im Spiel.

## Was so bleibt

| Regel im Projekt | Folge für diese Pakete |
|---|---|
| JavaScript, keine neue Bibliothek | der Auftrag nennt TypeScript; das Projekt hat keins und bekommt hier keins |
| Ein Karriere-Objekt `c`, als JSON gespeichert | alle neuen Felder sind schlichte Daten, keine Klassen |
| Module mit Haken in `hooks.js` | neue Teile tragen sich in `FEATURES` ein (`create`, `migrate`, `startWeek`, `finishRound`, `nextSeason`) |
| Jede Schicht hat einen Schalter, zuerst aus | `export const X = { on: false, … }` wie bei `DESK`, `ASSEMBLY`, `COUNCIL` |
| Zufall mit eigenem Samen | wie `deskRng`: gleicher Spielstand, gleiches Ergebnis, kein Einfluss auf Spiele |
| Texte mit `tr(deutsch, englisch)` | gespeichert werden Kennungen und Werte, nicht fertige Sätze |
| Regeln und Anzeige getrennt | Logik in `src/career`, Karten in `src/ui/clubhouse` |
| Was zum Verein gehört, steht in `CLUB_KEYS` | bei jedem neuen Feld entscheiden: Verein oder Person? |

**Verein oder Person** ist die wichtigste Frage für das lange Spiel:

| Gehört zum Verein (bleibt dort) | Gehört zur Person (kommt mit) |
|---|---|
| Präsidium, Gebäude, Chronik, DNA, Jahresrechnung | Ruf, Merkmale, Familie, Lebenslauf |

## Gesamtbild

```mermaid
flowchart TB
  subgraph Grundlage
    AN[(c.annals<br/>Gedächtnis)]
    DU[(c.due<br/>Vormerkungen)]
    BK[(c.books<br/>Jahresrechnung)]
  end
  subgraph Menschen
    OF[(c.assembly.offices<br/>Präsidium)]
    RP[(c.standing<br/>Ruf)]
    TR[(c.coaches<br/>Trainer)]
  end
  subgraph Welt
    CS[(c.clubState<br/>Zustand der Vereine)]
    FA[(c.facilities<br/>mit Zustand)]
  end
  EV[Anliegen, Ereignisse, Spiele] --> AN & DU
  DU --> EV
  AN --> WA[Wahl] & VM[Vermächtnis] & DN[Vereins-DNA] & EV
  OF --> EV & WA
  RP --> WA & AG[Angebote nach Abwahl]
  WA --> OF & RP
  BK --> VM & KR[Kassenkrise]
  FA --> KR2[Platzkrise] & BK
  TR --> CS --> EV
  VM --> NF[Nachfolger im Amt] --> OF
```

## Datenmodelle

### Gedächtnis (PM-02)

> **Gebaut 2027-01-02, einfacher als hier entworfen** (`src/career/annals.js`): Die vorhandene Liste `c.saga.chronicle` bekommt je Zeile Art (`k`) und Personen (`p: { Kennung: Name }`), das Gewicht folgt aus der Art. Der fertige Satz bleibt gespeichert. Warum, steht in [09](09_IMPLEMENTATION_ROADMAP.md). Der Rest dieses Abschnitts ist der Entwurf.

```js
// c.annals: ein Eintrag je Ereignis, das es wert ist. Kein fertiger Text, sondern Kennung und Werte.
{ id: 412, s: 7, r: 12, k: 'trainer_weg', w: 3, p: ['h4'], v: 'e5-mastbaum', x: { why: 'sacked', weeks: 6 } }
// id fortlaufend · s Saison · r Runde · k Art · w Gewicht 1–3 · p Personen · v Verein · x Werte für den Text
```

- **Anzeige:** `annalText(c, e)` baut den Satz aus `k` und `x`. Dadurch stimmt auch die Sprache nach einem Wechsel.
- **Abfrage:** `recall(c, { k, p, minAge })` liefert passende Erinnerungen. Das ist die einzige Schnittstelle für Ereignisse, Wahl und Vermächtnis.
- **Gewicht:** 3 = nie löschen, 2 = bleibt für die Lebenszeit der Person, 1 = verschwindet nach fünf Saisons (nur als Zahl im Jahresrückblick).
- **Alte Spielstände:** Vorhandene Chronikzeilen werden `{ k: 'text', x: { t: '…' } }`. Nichts geht verloren.
- `chronicle(c, text)` bleibt als Aufruf bestehen und schreibt diese Art. So muss kein einziger der vielen Aufrufer sofort geändert werden.

### Personen-Kennungen

Heute gibt es vier Arten, jemanden zu benennen. Ein Gedächtnis braucht eine.

| Wer | Heute | Kennung |
|---|---|---|
| Spieler, auch ehemalige | `idx` | `p123` |
| Eingestellter Trainer | `c.hired.id` | `h4` |
| Kind des Präsidenten | Vorname, später `idx` | `k-Lena`, danach `p…` mit Verweis |
| Amtsträger von außen | nur ein Name | `o7`, angelegt beim Amtsantritt |

Ein Helfer `personName(c, kennung)` löst auf. Er findet auch Tote (`c.farewell.dead`) und Ehemalige (`c.alumni`).

### Präsidium (PM-07)

```js
// c.assembly.offices, heute { vize: { kind, name, since, until }, jugend: … }; neu dazu: kasse und drei Felder
{ kind: 'organisator', name: 'Rainer Nagel', since: 23, until: 25,
  who: 'o7', wants: 'erfolg', manner: 'direkt', loyal: 55 }
```

Alte Stände: `migrate` ergänzt `wants`, `manner` und `loyal` aus dem Samen des Namens. Das Kassenamt bleibt leer bis zur nächsten Versammlung.

> **Gebaut 2027-01-02** (`src/career/cabinet.js`): ohne `migrate`. Wunsch und Art hängen fest am Namen und entstehen beim ersten Blick. Dazu `age`, `origin`, `last`, `warned`, `helped` und `c.assembly.gone` (die letzten vier, die im Streit gingen; daraus nimmt die Wahl ihre Gegner).

### Ruf (PM-08)

```js
c.standing = { v: 50, traits: ['haelt_wort'], kept: 6, broken: 1, sacked: [3, 4], ousted: [] } // gehört zur Person, nicht in CLUB_KEYS
```

> **Gebaut 2027-01-02** (`src/career/standing.js`): `kept` zählt die Zusagen in Folge, statt `broken` gibt es `black` (gute Jahre in Folge) und `builds` (Saisons mit großen Bauten). Beim Amtswechsel im Präsidium fängt der Ruf neu an.

### Vormerkungen (PM-09)

```js
// gebaut 2027-01-02 (due.js); c.later (afterwards.js) und c.desk.due (deskstories.js) bleiben daneben bestehen
c.due = [{ id: 'kind_trainer', s: 9, r: 4, ctx: { idx: 1204, name: '…', who: 'o7', warm: true, s0: 1 }, from: [6, 0, 1, 'kind_lockruf'] }]
// s, r = frühestens · ctx = wer vorkommt und was sich die Kette merkt · from = Entscheidung davor: Saison, Antwort (-1 liegen geblieben), gut?, Station
```

Der Entwurf wollte beide alten Listen in einer neuen zusammenlegen. Das brächte nur Umzugsrisiko und keinen Gewinn, denn Geschichten zählen in Wochen und Lebenswege
in Ereignissen. `turn` ersetzt `till`: Eine Station, die auf ihren Anlass wartet (das Spiel gegen den alten Trainer), nimmt nach zwei Saisons einen anderen Weg.

### Jahresrechnung (PM-12)

```js
c.books = [{ s: 7, in: 162357, out: 45370, top: [['Getränke', 51838], ['Eintritt', 43227]] }] // höchstens 30 Jahre, rund 120 Zeichen je Jahr
```

Nötig ist nur ein Zähler in `book()` (`finances.js`), der je Saison und Stichwort mitzählt. Das Kassenbuch selbst bleibt bei 60 Zeilen.

### Gebäude mit Zustand (PM-11)

```js
c.facilities.built = { kabine: 3 }          // heute: Kennung → Zeitpunkt
c.facilities.worn  = { kabine: 0.35 }        // neu, 0 = neu, 1 = marode; fehlt = 0
```

Ein eigenes Feld statt einer neuen Form von `built`: Alle vorhandenen Stellen (`hasFacility`, Grafik, Lizenz) laufen unverändert weiter.

### Trainer und Vereine (PM-13, PM-14)

```js
c.coaches   = { h4: { name, style, persona, quality, reputation, age, club: 'e8-sturmwarnung', since: 9, ended: 'sacked' } } // nur wer einmal bei uns war
c.clubState = { 'e8-sturmwarnung': { money: 1, mood: 0, trend: 1, pres: 'o31' } }                                         // −1, 0, 1
```

`coachOf(club)` fragt zuerst `c.coaches`, dann `c.cpuCoaches`, erst danach die feste Rechnung aus dem Vereinsnamen. So haben alte Stände
dieselben Trainer wie vorher, und die heutige Doppelung (01, „Zwei Wege für dasselbe“) verschwindet.

## Je Paket: Ausgangslage, Weg, Risiko

| Paket | Baut auf | Technischer Weg | Größtes Risiko |
|---|---|---|---|
| PM-01 | `legacy.js` `succeed`, `president.js` `becomePresident` | `succeed(c, cand, input, { office: 'president' })`: neue Person bekommt `office`, `presidentSince`, `bornPresident`; `c.hired` und Schreibtisch bleiben | viele Stellen fragen `startedAsPresident`; Zufall bestehender Karrieren darf sich nicht ändern |
| PM-02 | `sagas.js` `chronicle` | neues Modul `annals.js`, `chronicle` als Hülle, `c.saga` in `CLUB_KEYS` beachten: Lebenslauf der Person mitnehmen | Umfang der Umstellung; deshalb schrittweise |
| PM-03 | `awards.js`, `coachawards.js`, `review.js`, `opponents.js` | im `nextSeason`-Haken kürzen, nach Regel unten | Anzeigen, die alte Einträge erwarten |
| PM-04 | einzelne Zeilen | siehe 01, F-01 bis F-07 | F-01 ändert Kosten in Profiligen: messen |
| PM-05 | `ui/clubhouse/desk.js` `deskHint` | `situation(c)` in `src/career` liefert höchstens fünf Zeilen, die Anzeige malt nur | keins |
| PM-06 | `assembly.js`, `pressure.js` | `election.js`: Anlass, Gegner, Lager, Ergebnis; `holdAssembly` ruft es jedes dritte Jahr | doppelte Abwahl durch Wahl und Misstrauensantrag: von der Ansage im Winter bis zur Wahl kein Antrag. **Gebaut 2027-01-02** |
| PM-07 | `OFFICES` in `assembly.js` | drittes Amt, drei Felder, Meinung je Anliegen über `area` | 95 Anliegen brauchen eine Haltung: über `area` ableiten, nur Ausnahmen von Hand |
| PM-08 | `pressure.js` `makeOffers`, `lowerOffers` | Anzahl und Liga nach `c.standing` | zu harte Strafe: Untergrenze ein Angebot |
| PM-09 | `roll`, `settle`, `again`, `carryDesk` (`desk.js`), `releaseHired` | `due.js` und `deskchains.js`; alte Listen bleiben (Abweichung, siehe oben) | doppelte oder verlorene Fortsetzung beim Umstieg: Test mit altem Stand |
| PM-10 | `DESK.pause`, `rest` | Ruhe in Saisons statt fünf Wochen, zweite Textfassung `again` | Vorrat reicht in kurzen Ligen nicht: leere Wochen zulassen |
| PM-11 | `facilities.js`, `payUpkeep`, `hasFacility` | Zustand sinkt je Saison, `strength(c, id)` statt ja/nein nur an Stellen mit Zahlenwirkung | Lizenz darf nicht plötzlich verloren gehen: marode zählt dort weiter als vorhanden, mit Auflage |
| PM-12 | `finances.js` `book`, `etat.js` `members`, `debt.js` | Zähler je Saison; `members(c)` mal Faktor 0,7 bis 1,3 | Startphase darf nicht ärmer werden: Faktor startet bei 1,0 |
| PM-13 | `president.js`, `opponents.js`, `coachawards.js`, `coachrival.js` | `c.coaches`, eine Quelle für Gegner-Trainer | Spielstärke: Gegner-Trainer wirkt auf Taktik, also Ergebnisse messen |
| PM-14 | `pyramid.js`, `investor.js`, `transfers.js` | Sommerhaken für eigene Liga ±1, Nachrichten aus dem Ergebnis | darf die Ergebnisverteilung nicht verschieben |
| PM-15 | `academy.js`, `staff.js`, `legends.js`, `generations.js` | Kandidatenlisten fragen zuerst Ehemalige; Kennung bleibt `p…` | Karteileichen: nur Personen mit Gedächtniseintrag bleiben |
| PM-16 | `legacy.js` `eras`, `museum.js` | Ära bekommt `score` und `deeds`, berechnet beim Abschied | alte Ären haben die Felder nicht: Anzeige ohne sie |
| PM-17 | `friendlies.js`, `oldboys.js` | Testspiel mit Anlass; Mannschaft aus Ehemaligen | Ehemalige ohne Spielerdaten: nur mit `idx` |
| PM-18 | `generations.js`, `women.js` | Zahl und Art der Nachkommen | Namensgleichheit |
| PM-19 | `c.due`, `debt.js`, PM-07, PM-11 | drei Ketten mit Zustand `c.crisis` (höchstens eine) | Spirale ohne Ausweg: Test „jede Krise endet“ |
| PM-20 | `c.annals`, `c.books` | im Sommer aus fünf Jahren berechnet | Rückkopplung: Wirkung klein halten |

## Zusammenspiel der wichtigsten Abläufe

### Nachfolge im Amt (PM-01)

```mermaid
sequenceDiagram
  participant S as Sommer
  participant L as legacy.js
  participant G as Gedächtnis
  participant N as Nachfolger
  S->>L: Frage nach dem Abschied
  L->>L: Präsidium oder Mannschaft?
  alt Präsidium
    L->>G: Ära abschließen, Bilanz rechnen
    L->>N: Person wird Präsident
    Note over N: Trainer, Schreibtisch, Zusagen und Präsidium laufen weiter
  else Mannschaft
    L->>N: wie heute: neuer Trainer
  end
  N->>G: erster Eintrag der neuen Amtszeit
```

### Wahl (PM-06)

```mermaid
stateDiagram-v2
  [*] --> Ruhig
  Ruhig --> Gerede: Wahljahr und ein Grund im Gedächtnis
  Ruhig --> Handzeichen: Wahljahr ohne Grund
  Gerede --> Wahlkampf: Gegner tritt an
  Gerede --> Handzeichen: Aussprache gelingt
  Wahlkampf --> Gewonnen
  Wahlkampf --> Verloren
  Gewonnen --> Ruhig: Gegner geht, schmollt oder kommt ins Präsidium
  Handzeichen --> Ruhig
  Verloren --> [*]: Angebote nach Ruf
```

## Speichern über Jahrzehnte

| Was | Art | Grenze | Größe nach 30 Saisons |
|---|---|---|---:|
| Gedächtnis, Gewicht 3 | dauerhaft | etwa 4 je Saison | rund 13 KB |
| Gedächtnis, Gewicht 1 und 2 | vergeht | höchstens 400 Einträge | höchstens 44 KB |
| Vormerkungen | wird abgearbeitet | höchstens 40 | unter 5 KB |
| Präsidium, Ruf, Zustand der Gebäude | überschrieben | fest | unter 2 KB |
| Jahresrechnung | dauerhaft | 30 Jahre | 4 KB |
| Trainer, die bei uns waren | dauerhaft | 60 | 12 KB |
| Zustand der Vereine | überschrieben | rund 200 | 12 KB |
| **Zuwachs** | | | **rund 90 KB** |

Die Größen sind gerechnet: Einträge mal gemessener Länge ähnlicher Datensätze (110 Zeichen je Eintrag), nicht im Spiel gemessen.

**Was PM-03 dafür einspart**, am größten Stand nach 30 Saisons (774 KB):

| Liste | Heute | Regel | Danach |
|---|---:|---|---:|
| `reviews` | 150 KB | letzte 5 Saisons ganz, davor ohne Ergebnisse, Tabelle und Kader | rund 45 KB |
| `awards` | 66 KB | eigene dauerhaft, fremde 3 Saisons, ohne fertigen Text | rund 12 KB |
| `coachAwards` | 54 KB | ebenso | rund 10 KB |
| `meetings` | 27 KB | je Gegner die letzten 10 und die Bilanz | rund 10 KB |
| **Ersparnis** | | | **rund 220 KB** |

Unterm Strich wird ein alter Spielstand also **kleiner**, obwohl mehr gemerkt wird.

## Jahreswechsel: was geschieht womit

| Dauerhaft | Jede Saison neu | Wird zusammengefasst | Beim Vereinswechsel |
|---|---|---|---|
| Gedächtnis 3, Ären, Legenden, Jahresrechnung | Haushalt, Ziel, Schreibtisch, Zustand der Vereine | Rückblicke, fremde Auszeichnungen, Begegnungen | Vereinsdaten bleiben beim alten Verein (Kurzfassung in `pastClubs`), Person nimmt Ruf, Familie und Lebenslauf mit |

## Versionen und alte Spielstände

- `SAVE_VERSION` bleibt 1. Neue Felder kommen mit `??=` dazu, wie bisher. Das hat sich über 175 Versionen bewährt.
- Bei PM-02 werden alte Listen **überführt, nicht gelöscht**: erst nach dem ersten erfolgreichen Speichern entfällt die alte Form. Bei PM-09 bleiben sie ganz bestehen.
- Vor PM-02 sollte SAV-03 aus dem [Code-Audit](../audits/SUNDAY_LEAGUE_TECHNICAL_AUDIT.md) erledigt sein (Prüfung beim Laden und Importieren).
- Jeder Schritt bekommt einen Test mit einem echten alten Spielstand je Startart.

## Der Ring der Dateien

128 Dateien laden sich gegenseitig (ARC-01). Neue Module sollen ihn nicht vergrößern: `annals.js`, `due.js` und `election.js` importieren
**nicht** aus `career.js`, sondern bekommen `c` übergeben. Ein Test kann das absichern (Zahl der Dateien im Ring darf nicht steigen).

## Warum kein neues Ereignis-Framework

Es gibt schon drei gute Muster: gewürfelte Ereignisse (`events.js`), Anliegen (`deskmatters.js`) und Geschichten (`tale`). Ein viertes würde
95 Anliegen und 242 Ereignisse veralten lassen. Besser ist es, das Muster der Geschichten um drei Dinge zu erweitern: Zeit in Saisons, Bezug auf
das Gedächtnis, feste Personen. Begründung in [06](06_EVENT_SYSTEM.md).
