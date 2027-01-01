# 08 – Bedienung

## Das Problem in Zahlen

Gemessen auf Handy-Größe (390 × 844) mit einem echten Spielstand in Saison 7:

- Die Seite „Du“ ist **zehn Bildschirme lang**, mit 89 Knöpfen und rund 1.000 Wörtern.
- Darin liegen Dinge mit völlig verschiedener Dringlichkeit untereinander: ein Anliegen für diese Woche, der Haushalt für das Jahr, das eigene Profil.
- Die Startseite zeigt nur einen Satz und eine Zahl. Dass die Pacht ausläuft oder ein Versprechen bald fällig ist, steht dort nicht.

## Die sechs Fragen

Der Auftrag verlangt, dass diese Antworten immer sichtbar sind.

| Frage | Heute | Neu |
|---|---|---|
| Was ist jetzt wichtig? | Zahl am Reiter | „Lage“, Zeile 1 |
| Welche Entscheidungen stehen aus? | Karten im Büro | „Lage“ mit Sprung zur Karte |
| Was droht? | Chatzeile, geht unter | „Lage“, rote Zeile |
| Was läuft langfristig? | verstreut auf vier Seiten | Seite „Langfristig“ |
| Was hat früher gewirkt? | nirgends | „Wirkt noch nach“ |
| Was sind meine Ziele? | Zukunftsplan unten | Seite „Langfristig“, oben |

## PM-05: Lage

Ein Block oben im Büro und verkürzt auf der Startseite. Höchstens **fünf** Zeilen, nach Dringlichkeit. Ist nichts los, steht dort genau das.

```
┌────────────────────────────────────┐
│ LAGE · Woche 14                    │
│ ! Pacht endet in 2 Saisons –       │
│   ohne Verlängerung kein Ausbau  › │
│ • 2 Anliegen, 2 Abende frei      › │
│ • Versprochen: Flutlicht bis       │
│   Saisonende                     › │
│ ~ Rainer (Kasse) ist verstimmt   › │
│ ↺ Mika, den du 2031 gehalten hast, │
│   ist Kapitän geworden             │
└────────────────────────────────────┘
```

| Zeichen | Bedeutung | Höchstens |
|---|---|---:|
| ! | droht, mit Frist | 2 |
| • | zu entscheiden | 2 |
| ~ | läuft oder bahnt sich an | 1 |
| ↺ | wirkt nach | 1 |

Regeln: Jede Zeile nennt Frist oder Folge. Jede Zeile ist antippbar und führt zur richtigen Stelle. Keine Farbe ohne Zeichen (Farbsehschwäche).

## Das Büro in drei Seiten statt einer

| Seite | Inhalt | Ziel |
|---|---|---:|
| **Diese Woche** | Lage, Schreibtisch, Runden, Presse, Trainergespräch | höchstens 3 Bildschirme |
| **Langfristig** | Plan, Präsidium, Versprechen, laufende Bauten, Pacht, Wahl | höchstens 3 |
| **Ich** | Profil, Familie, Ruf, Ära, Schwierigkeit | höchstens 2 |

Technisch ist das derselbe Weg wie bei den vorhandenen Unterseiten (`AREAS` in `ui/Clubhouse.js:77`). Die Karten selbst bleiben.

## Seiten im Überblick

| Seite | Heute | Änderung |
|---|---|---|
| Dashboard | Startseite, 3,2 Bildschirme | oben die zwei dringendsten Zeilen der Lage |
| Vereinsübersicht | „Vereinsleben“, 5 Bildschirme | Ruf des Vereins (PM-20) als ein Satz |
| Vorstand | zwei Namen in der Versammlung | drei Gesichter mit Anliegen und Haltung |
| Finanzen | Kassenbuch, 6,4 Bildschirme | oben Jahresrechnung, Buchungen dahinter |
| Infrastruktur | Liste nach Gruppen | Zustand als Wort, Sanierung an der Stelle des Ausbaus |
| Jugend | vorhanden | „aus der Jugend“ beim Spieler und im Amt |
| Transfers | vorhanden | keine |
| Ereignisse | Chat und Telefon | keine eigene Seite, sonst lesen Spieler alles doppelt |
| Chronik | Liste, alles gleich groß | „Wichtig“ und „Alles“, nach Saison, mit Personen |
| Vermächtnis | eine Zeile je Ära | Reihe der Präsidenten im Museum |
| Medien und Fans | Zeitung, Kneipe | keine |

### Präsidium

```
┌────────────────────────────────────┐
│ [Gesicht] Rainer Nagel · Kasse     │
│ will: sparen      Draht: verstimmt │
│ „Das Flutlicht war zu früh.“       │
└────────────────────────────────────┘
```

Bei einem Anliegen, unter der Antwort:

```
Neuen Rasenmäher kaufen (2.560 €)
  Rainer: zu teuer · Annika: endlich
```

Treue wird als Wort gezeigt (eng, gut, abwartend, verstimmt, kurz vor dem Absprung), nicht als Zahl.

### Chronik

- **Wichtig** ist voreingestellt: Titel, Auf- und Abstieg, Amtswechsel, Bauten, Legenden, große Entscheidungen. Etwa vier Zeilen je Saison.
- **Alles** zeigt den Rest.
- Namen sind antippbar und zeigen alle Einträge zu dieser Person. Das ist die billigste Art, Geschichte erlebbar zu machen.

### Abschied

Ein eigener Bildschirm in der Art der Montagsausgabe: Bild, Beiname, fünf Sätze, darunter „Das Amt übergeben an …“. Einmal in zwanzig Saisons darf das groß sein.

## Regeln für alle neuen Teile

| Regel | Warum |
|---|---|
| Höchstens **eine** neue Karte je Paket, sonst eine alte ersetzen | Das Büro ist schon zu lang |
| Folge steht vor der Entscheidung da | „Rainer ist dagegen“, „wirkt erst in ein paar Jahren“ |
| Spätere Folgen werden angekündigt, nicht verraten | „Das wird dir noch einmal begegnen.“ |
| Kein Fenster, das die Woche sperrt, außer Wahl und Abschied | Der Spieltag ist der Star |
| Lesbar bei 360 px Breite, Tippfläche mindestens 44 px | übliche Mindestgröße für Finger |
| Deutsch und Englisch von Anfang an | sonst bricht die zweite Sprache wie früher in der Chronik |
| Bedienelemente aus `src/ui/ds.js` und eigene Pixel-Symbole | einheitliches Aussehen |

## Erklären ohne Handbuch

- Beim ersten Mal ein Satz an Ort und Stelle: „Du hast zwei Abende je Woche. Was liegen bleibt, regelt sich, aber selten in deinem Sinn.“
- Der Trainer erklärt selbst, was er übernimmt: „Um Aufstellung und Training kümmere ich mich. Spieler holen musst du.“ Das steht heute nirgends.
- Die Lage erklärt den Rest, weil sie sagt, **warum** etwas wichtig ist.
