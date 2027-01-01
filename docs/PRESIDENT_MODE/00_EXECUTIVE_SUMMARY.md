# 00 – Zusammenfassung

Gesamtprüfung des Präsidentenmodus (ROADMAP 90). Stand 2027-01-01, Spielstand `c3d3fca`. **Nur geprüft und aufgeschrieben, nichts am Spiel geändert.**

## Das Urteil in fünf Sätzen

1. Der Präsidentenmodus ist **fertig spielbar und gut**, besonders in den ersten fünf Saisons.
2. Nach etwa zehn Saisons kennt man fast alles, und Entscheidungen wirken Wochen statt Jahre.
3. Wenn der erste Präsident aufhört, **endet der Modus**: Der Nachfolger wird Trainer. Das geschah in 15 von 16 Langläufen nach 14 bis 26 Saisons;
   im sechzehnten war die Figur am Ende 80, und dann ist Schluss.
4. Fast alle Zutaten für eine Vereinsgeschichte sind im Code schon da. Es fehlt, dass sie sich **aneinander erinnern**.
5. Der beste erste Schritt ist klein: das Amt weitergeben können und sieben gefundene Fehler beheben.

## Wie geprüft wurde

| Was | Umfang |
|---|---|
| Code gelesen | 42 Systeme mit Fundstelle ([01](01_CURRENT_STATE_AUDIT.md)) |
| Ideen bewertet | 155 nach neun Kriterien ([02](02_FEATURE_EVALUATION.md)) |
| Wirklich gerechnet | 16 Karrieren über 30 Saisons, 480 Saisons, 0 Fehler ([07](07_LONG_TERM_SIMULATION.md)) |
| Bildschirme | vier Seiten in Handy-Größe gemessen, am Anfang und in der Mitte einer Saison ([08](08_UI_UX_CONCEPT.md)) |
| Nicht geprüft | echtes Android-Gerät, Spielspaß mit Menschen, Liga 10 bis 12 über lange Zeit |

## Die zehn Fragen

### 1. Wie gut ist der Modus aufgestellt?

| Zeitraum | Urteil | Warum |
|---|---|---|
| Saison 1 bis 5 | stark | knappes Geld, 27 bis 51 neue Anliegen in drei Jahren, jede Ausgabe zählt |
| Saison 6 bis 10 | ordentlich | Aufstiege bringen Neues, der Rest wiederholt sich |
| Saison 11 bis 20 | schwach | über 90 % der Anliegen bekannt, in Liga 7 und 8 bleibt gut die Hälfte der Einnahmen übrig |
| danach | bricht ab | der Nachfolger ist Trainer |

### 2. Welche Systeme sind besonders gut?

- **Der Schreibtisch** (`desk.js`): echte Entscheidungen mit Preis, Abend und Folge.
- **Die 14 Geschichten** (`deskstories.js`): Jede Antwort führt woanders hin. Das ist das Muster für alles Weitere.
- **Presserunden mit Versprechen** (`pressroom.js`): Das Spiel prüft nach, ob man Wort hält.
- **Die festen Runden** (`councils.js`): klein, mit Vertrauen, das steigt und fällt.
- **Legenden, Söhne, Lebenswege** (`legends.js`, `generations.js`, `health.js`): Die Welt altert schon glaubwürdig.

### 3. Wo sind die größten Lücken?

1. Kein Weg vom Präsidenten zum nächsten Präsidenten (`succeed` in `legacy.js:290`).
2. Der Verein merkt sich Sätze, aber keine Personen und Ursachen.
3. Das Präsidium besteht aus zwei Namen ohne Meinung. Das Ergebnis der Versammlung bindet nicht.
4. Scheitern hat keine Folge: Nach jeder Abwahl wartet sofort ein neuer Verein. Der schlechte Testspieler hatte 48 Vereine in 30 Jahren.
5. Gebäude altern nie, deshalb hat Geld ab Saison 12 oft keine Aufgabe mehr.
6. Die Seite „Du“ ist zehn Bildschirme lang, und das Wichtigste steht nicht oben.

### 4. Die fünf neuen Teile mit dem größten Mehrwert

| | Paket | Warum |
|---:|---|---|
| 1 | **PM-01 Nachfolge im Präsidium** | macht den Modus endlos |
| 2 | **PM-02 und PM-09 Gedächtnis und Ketten über Jahre** | Entscheidungen aus Saison 1 zählen in Saison 10 |
| 3 | **PM-06 Wahl mit Gegenkandidat** | ein Höhepunkt alle drei Saisons, mit Rivalen aus dem eigenen Haus |
| 4 | **PM-07 Präsidium mit Gesichtern** | Streit und Treue statt Zahlen |
| 5 | **PM-15 und PM-16 Vom Kind ins Amt, Vermächtnis** | das Ziel von zwanzig Jahren |

### 5. Was sollte nicht gebaut werden?

Marketingverantwortlicher, Merchandise, Spielerberater, Social Media, ein Gemeindepokal und die Auflösung des eigenen Vereins als Karriereende. Gründe je Idee in
[02](02_FEATURE_EVALUATION.md). Ebenso nicht: ein neues Ereignis-Framework, volle Kassen für rund 200 Vereine, eine Endpunktzahl
([11](11_OPEN_QUESTIONS_AND_RISKS.md)).

### 6. Welche technischen Grundlagen fehlen?

- ein **Gedächtnis** mit Art, Person, Verein und Gewicht (`c.annals`), statt reiner Textzeilen
- **Folgen nach Saisons** statt nur Wochen (`c.due`), an einer Stelle statt an zweien
- **Grenzen für wachsende Listen**: Ein Stand wächst bis 805 KB; drei Plätze mit Sicherung stoßen an die Grenze des Speichers
- **Prüfung beim Laden** alter Stände (SAV-03 aus der technischen Prüfung)
- ein Langlauf über mehr als 20 Saisons mit Amtsübergabe als fester Test

Nicht nötig: neue Datenbank, neue Programmiersprache, Umbau des Spiels.

### 7. Wie bleibt eine Karriere über 20 bis 30 Saisons interessant?

Mit vier Takten, die ineinandergreifen: die Woche am Schreibtisch, die Saison mit Jahresrechnung, **die Amtszeit mit Wahl**, **die Generation mit
Übergabe**. Die ersten beiden gibt es. Dazu muss sich die Aufgabe ändern: erst aufbauen, dann erhalten, dann loslassen.

### 8. Wie entsteht eine gemeinsame Welt?

Durch **dieselben Menschen in neuen Rollen**. Ein Kind vom Kleinfeld wird Spieler, Legende, Jugendleiter, Präsidentin. Ein zu früh entlassener
Trainer gewinnt mit dem Nachbarn gegen euch. Technisch heißt das: erst im Gedächtnis suchen, ob jemand Bekanntes passt, und nur sonst einen neuen Namen erfinden.

### 9. Kleiner Aufwand, große Wirkung

| Was | Aufwand | Wirkung |
|---|---|---|
| PM-01 Nachfolger bleibt Präsident | S–M | der Modus endet nicht mehr |
| PM-04 sieben Fehler | S | Trainerlohn, Pachtwarnung, Chronik stimmen |
| PM-05 „Lage“ in fünf Zeilen | M | nie mehr suchen, was wichtig ist |
| PM-10 Anliegen ruhen eine Saison statt fünf Wochen | M | deutlich weniger Wiederholung |
| PM-08 Ruf | S–M | Scheitern wird eine Geschichte |

### 10. Meine Vision

Nach zwanzig Jahren sitzt du in der Kneipe, an der Wand ein Foto von 2027. Darauf ein zwölfjähriges Mädchen, das damals aufhören wollte, und du hast
mit ihr geredet. Heute ist sie die neue Präsidentin. Neben dir sitzt der Kassenwart, der zweimal gegen dich angetreten ist. Draußen steht die Tribüne, die du
zu teuer gebaut hast und die jetzt alle lieben. Das Spiel sagt dir nicht, wie viele Punkte du hast. Es sagt: „So einen wie dich hatten wir noch nicht.“
Dann fragt es, ob du als sie weitermachen willst.

Nichts daran braucht neue Technik im Spiel selbst. Es braucht Gedächtnis, Gesichter und Zeit.

## Abschließendes Urteil

| Bereich | Einschätzung | Begründung |
|---|---|---|
| Entwicklungsstand | **fertig spielbar**, kein Prototyp | keine Attrappen gefunden |
| Technische Reife | 4 von 5 | 480 Saisons ohne Fehler, Laden in Millisekunden; zwei Dinge wachsen ohne Grenze |
| Tiefe, kurz | 4 von 5 | echte Entscheidungen, knappe Mittel |
| Tiefe, lang | 2 von 5 | Wiederholung, keine späten Folgen, Abbruch bei der Übergabe |
| Langzeitpotenzial | 5 von 5 | Legenden, Söhne, Chronik, Familien und Ären sind schon da und warten auf Verbindung |

Die Noten sind Einschätzungen, keine Messwerte.

**Größte Risiken:** zu viele neue Karten im vollen Büro, alte Spielstände, und Texte, die sich abnutzen. Gegenmittel in [11](11_OPEN_QUESTIONS_AND_RISKS.md).

## Empfohlene nächste Schritte

| Schritt | Inhalt | Ergebnis |
|---:|---|---|
| 1 | PM-04 + PM-01 | sieben Fehler weg, Präsident folgt auf Präsident |
| 2 | PM-05 + PM-10 | klares Büro, weniger Wiederholung |
| 3 | spielen und entscheiden | danach die Prüfung von Trainer und Spielertrainer (ROADMAP 91), weil beide dieselbe Grundlage brauchen |
| 4 | PM-03 + PM-02, dann PM-07, 08, 06, 09 | Gedächtnis, Präsidium, Ruf, Wahl, lange Ketten |

Der ganze Plan mit Abhängigkeiten und Abnahme steht in [09](09_IMPLEMENTATION_ROADMAP.md). **Gebaut wird erst nach Freigabe, Schritt für Schritt.**

## Die Dokumente

| Nr. | Inhalt |
|---|---|
| [01](01_CURRENT_STATE_AUDIT.md) | Bestandsaufnahme mit Fundstellen und den Fehlern F-01 bis F-07 |
| [02](02_FEATURE_EVALUATION.md) | 155 Ideen mit Punkten und Empfehlung |
| [03](03_GAMEPLAY_SYSTEMS.md) | die 20 Pakete aus Sicht des Spielers |
| [04](04_SYSTEM_ARCHITECTURE.md) | Aufbau, Daten, alte Spielstände |
| [05](05_LEGACY_AND_GENERATIONS.md) | Nachfolge, Vermächtnis, Generationen |
| [06](06_EVENT_SYSTEM.md) | Ereignisse und zehn lange Ketten |
| [07](07_LONG_TERM_SIMULATION.md) | 30 Saisons gerechnet, drei Verläufe gedacht |
| [08](08_UI_UX_CONCEPT.md) | Bedienung |
| [09](09_IMPLEMENTATION_ROADMAP.md) | Umsetzungsplan |
| [10](10_QA_AND_TEST_STRATEGY.md) | Prüfungen und Grenzen |
| [11](11_OPEN_QUESTIONS_AND_RISKS.md) | offene Fragen und Risiken |
