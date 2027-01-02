# 05 – Vermächtnis und Generationen

Das Kapitel mit der höchsten Bedeutung: Wie wird aus vielen Saisons eine Geschichte?

## Was heute bleibt, wenn ein Präsident geht

Aus einer Karriere mit Start in der Bezirksliga, nach 23 Saisons, wörtlich aus dem Spielstand:

```json
{"name":"Uwe Brandt","from":1,"to":23,"seasons":23,"titles":1,"ups":5,"downs":3,"best":1,"age":72,"successor":"Lena Brandt","how":"kind"}
```

Dazu ein Name auf der Liste der Ehrenpräsidenten. Von über 20 Bauten, zwei Trainern, Hunderten Entscheidungen und 23 Versammlungen steht nichts darin.
Danach ist Lena **Trainerin**, und der Trainer, den Uwe geholt hat, wird verabschiedet.

Was schon gut ist und bleibt:

| Baustein | Fundstelle | Nach 30 Saisons gemessen |
|---|---|---|
| Legenden mit vier Ehrungen | `legends.js` | 7 bis 22 bei ordentlicher Führung |
| Söhne in der A-Jugend | `generations.js` | 4 bis 9 (ohne Vereinswechsel) |
| „Erstes Tor – wie früher sein Vater“ | `generations.js` | ja, in der Chronik |
| Todesfälle, Gedenken, Nachlass | `farewell.js`, `afterwards.js` | 1 bis 5 |
| Museum, Trikots, Fotos | `museum.js` | jede Saison ein Foto |
| Eigene Kinder mit Alter | `legacy.js`, `privat.js` | ab 23 mögliche Nachfolger |

## Das Ziel in einem Bild

```mermaid
flowchart LR
  K[Kind in der E-Jugend] --> A[A-Jugend] --> S[Spieler] --> KA[Kapitän]
  KA --> L[Legende]
  S --> AH[Alte Herren]
  L & AH --> JT[Jugendtrainer]
  L --> TR[Trainer, auch anderswo]
  JT --> VO[Präsidium]
  TR --> VO
  VO --> PR[Präsident] --> EH[Ehrenpräsident] --> AN[Andenken]
  PR -- hat Kinder --> K
  S -- hat Kinder --> K
  classDef neu stroke:#2e7d32,stroke-width:3px
  class JT,VO,PR,TR neu
```

Grün umrandet: Übergänge, die heute fehlen oder nur einzeln möglich sind. Die übrigen Stationen gibt es.

## PM-01: Das Amt geht weiter

**Regeln**

1. Ab 62 fragt das Spiel wie heute jedes zweite Jahr, ab 70 jedes Jahr, mit 80 ist Schluss. Zurücktreten geht jeden Sommer.
2. Zuerst die Frage: Präsidium oder Mannschaft?
3. Fürs Präsidium gibt es höchstens vier Kandidaten, damit es eine Entscheidung bleibt und keine Liste.
4. Der eingestellte Trainer bleibt. Seine Laune hängt davon ab, wie er zum Alten stand.
5. Offene Geschichten, Zusagen und Bauten laufen weiter. „Das hatte dein Vater noch versprochen.“

**Den Nachfolger aufbauen** ist der eigentliche Reiz. Wer seine Tochter mit 24 ins Jugendamt holt, hat mit 72 eine erfahrene Nachfolgerin, oder eine,
die längst hingeschmissen hat.

| Vorbereitung | Wirkung beim Amtswechsel |
|---|---|
| zwei Amtszeiten im Präsidium | kennt Sponsoren: keine Verluste beim Wechsel |
| nie eingebunden | ein halbes Jahr lang ein Abend weniger |
| Streit mit dem Präsidium | Rücktritt des Vize gleich zu Beginn |

## PM-16: Die Bilanz

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/balance.js`). Anders als hier: „Jugendarbeit stark“ heißt acht Kinder, die es neu in die Erste schaffen, das Bild gibt es ab sechs Saisons
oder nach einer Abwahl, und der größte Sieg steht weiter bei den Rekorden im Museum. Das Stadion bekommt keinen Namen aus dem Präsidium, weil es schon einen eigenen haben kann.

Fünf Bereiche, jeder mit einem Satz statt einer Note, dazu ein Beiname.

| Bereich | Gemessen an | Beispiel |
|---|---|---|
| Sport | Liga bei Beginn und Ende, Titel, größter Sieg | „Übernommen in der Kreisliga A, übergeben in der Landesliga“ |
| Bauten | gebaut, saniert, hinterlassener Zustand | „Sechs Bauten. Das Dach der Tribüne ist Sache der Nachfolgerin“ |
| Jugend | eigene Spieler in der Ersten, heutige Amtsträger | „Elf Kinder aus der eigenen Jugend spielten in der Ersten“ |
| Geld | Kasse bei Beginn und Ende, Jahre im Minus | „41.000 € mehr als am ersten Tag“ |
| Wort | gehaltene und gebrochene Versprechen | „Von 14 Versprechen 11 gehalten“ |

**Beinamen** kommen aus dem Stärksten und dem Schwächsten: der Baumeister, die Jugendmutter, der Sparsame, der Glücksritter, der, der alle gefeuert hat.
Ein Beiname darf wehtun. Keine Gesamtpunktzahl: Sie lädt zum Optimieren ein und macht die Geschichte klein.

**Was den Ort überdauert:**

| Bedingung | Andenken |
|---|---|
| drei oder mehr große Bauten | ein Gebäude trägt den Namen |
| zwei Amtszeiten ohne Abwahl | Bild in der Reihe der Präsidenten |
| Jugendarbeit stark | ein Jugendturnier heißt nach der Person (nur Name, kein neuer Wettbewerb) |
| abgewählt | Bild hängt trotzdem, etwas schief |

**Was der Nachfolger spürt**, für höchstens drei Saisons: Gebäude und ihr Zustand, Schulden oder Polster, ein Freund, ein Gegner, ein offenes Versprechen.
Danach ist er selbst verantwortlich.

## PM-15: Vom Kind ins Amt

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/known.js`): der Übergang ins Präsidium und weiter zur Nachfolge. Noch offen: die Frage „Und jetzt?“ am Ende der Laufbahn und Spieler, die
anderswo Trainer werden (PM-13).

| Übergang | Heute | Neu |
|---|---|---|
| Jugend → Erste | vorhanden | – |
| Erste → Ende der Laufbahn | vorhanden | das Spiel fragt: „Und jetzt?“ bei allen mit 60 Spielen |
| Ehemaliger → Ehrenamt | möglich, wenn er es als Spieler schon hatte | Ehemalige stehen auf der Liste oben, mit Geschichte |
| Ehrenamt → Präsidium | fehlt | nach drei Jahren im Ehrenamt wählbar |
| Präsidium → Präsident | fehlt | Nachfolger oder Gegenkandidat |
| Spieler → Trainer anderswo | fehlt | Legenden mit Trainerschein tauchen bei Nachbarn auf |

**Menge begrenzen:** Im Gedächtnis bleiben nur Personen, die etwas erlebt haben (Gewicht 2 oder 3) oder ein Amt tragen. Bei vier bis sechs je Saison
sind das nach 30 Jahren 120 bis 180 Menschen. Das sind wenige genug, um sich an sie zu erinnern.

## PM-18: Familien

| Heute | Neu |
|---|---|
| höchstens ein Sohn im Jahr (Chance 40 %) | bis zu zwei, abhängig von der Zahl der Ehemaligen |
| nur Söhne | auch Töchter, sie gehen ins Frauenteam |
| nur ab 20 Einsätzen oder 8 Toren | auch Kinder von Ehrenamtlichen und Präsidenten |
| – | Brüder gleichzeitig im Kader |

Die Grenzen aus ROADMAP 79 gelten unverändert: kein Tod von Kindern, kein Suizid, keine eigene Figur, die im Amt stirbt.

## Jugend, Trainer, Funktionäre, Vereine: eine gemeinsame Welt

Der Zusammenhang entsteht nicht durch ein großes System, sondern durch **eine Kennung je Mensch und einen Ort für Erinnerungen**:

1. Mika spielt (`p1204`), hört auf, wird Jugendleiter. Die Kennung bleibt `p1204`.
2. Jedes wichtige Ereignis mit ihm trägt diese Kennung.
3. Braucht das Spiel einen Gegenkandidaten, einen Trainer oder einen Gast zum Jubiläum, fragt es zuerst das Gedächtnis und erfindet erst dann jemanden.

Regel drei ist der ganze Trick: **Erst kennen, dann erfinden.** Heute ist es überall umgekehrt.

## Vereinswechsel

Gemessen: Eine Karriere mit Abwahl in Saison 29 hatte danach 15 Zeilen Chronik statt über 400. Die 28 Jahre davor waren fort.

| Bleibt beim alten Verein | Kommt mit |
|---|---|
| Chronik, Präsidium, Museum, Bauten | Lebenslauf der Person (Gewicht 3), Ruf, Familie |

Der alte Verein steht in `pastClubs` mit einer Kurzfassung. Trifft man ihn wieder, erinnert sich jemand. Und: **Zurückkehren** soll möglich sein.
Ein Verein, der einen vor zehn Jahren abgewählt hat und jetzt anruft, ist eine bessere Geschichte als ein neuer Wappentausch.

## Was bewusst klein bleibt

| Idee | Warum klein |
|---|---|
| Stammbaum als Bildschirm | viel Anzeige für etwas, das drei Sätze besser erzählen |
| Vererbte Spielstärke | Söhne sind heute schon leicht besonders; mehr würde das Züchten belohnen |
| Präsident als Denkmal in 3D | hübsch, aber ohne Folge; höchstens ein Schild |
