# 07 – Langzeitsimulation

Zwei Teile, klar getrennt: **A ist gerechnet**, mit dem echten Code auf dem Stand `c3d3fca`. **B ist gedacht**: Was würden die Vorschläge daraus machen?

# Teil A – Wirklich gelaufen

## Messweg

| Punkt | Umsetzung |
|---|---|
| Umfang | 16 Karrieren über 30 Saisons = 480 Saisons, **0 Fehler** |
| Start | als Präsident, 51 Jahre, verheiratet, eine Tochter von 14 |
| Spielweisen | **klug** (Antwort mit der besten Folge, baut früh), **mittel** (zufällig, mit Polster), **schlecht** (billigster Trainer, lässt den Schreibtisch liegen, baut nicht) |
| Startligen | 1 Freizeitliga, 5 Bezirksliga, 9 Regionalliga |
| Ligagrößen | echte Größen, 10 bis 20 Vereine |
| Woche | alles, was das Spiel bietet: Ereignis, Schreibtisch, Runden, Trainergespräch, Sponsoren, Ausbau, Pacht, Versammlung, Plan |
| Spiele | Schnellmodell (`quickmatch.js`) |
| Speichern | nach jeder Saison gespeichert und neu geladen |

**Abweichungen vom echten Spielen:** keine 3D-Spiele, keine eigenen Transfers, keine Preisänderung beim Eintritt, keine Pokalspiele von Hand.
Neun Läufe entstanden, bevor mein Testspieler die Pacht verlängerte. Ihre Geldzahlen werden hier nicht verwendet, nur ihre übrigen Werte.
Die Tabellen zeigen die **sieben** Läufe mit Pacht oder Kauf und Jahresrechnung.

## Sieben Karrieren im Verlauf

| Spielweise, Start | Liga S1 / 5 / 10 / 20 / 30 | Kasse in S1 / 10 / 20 / 30 (€) | Abgewählt oder entlassen | Trainer |
|---|---|---|---:|---:|
| klug, Freizeitliga | 1 / 1 / 1 / 3 / 4 | 1.522 / 5.667 / 13.916 / 73.135 | 0 | 2 |
| klug, Bezirksliga | 5 / 5 / 6 / 7 / 9 | 2.412 / 55.679 / 699.090 / 153 * | 2 * | 4 |
| klug, Regionalliga | 9 / 9 / 8 / 9 / 9 | 85.424 / 161.983 / 109.074 / 1.604.237 | 6 | 17 |
| mittel, Freizeitliga | 1 / 2 / 3 / 4 / 4 | 1.402 / 16.895 / 32.563 / 116.940 | 0 | 12 |
| mittel, Bezirksliga | 5 / 5 / 5 / 6 / 7 | 7.330 / 114.594 / 44.526 / 726.262 | 2 | 9 |
| mittel, Regionalliga | 9 / 7 / 6 / 4 / 6 | 86.754 / 30.180 / 15.201 / 122.526 | 12 | 24 |
| schlecht, Bezirksliga | 5 / 4 / 4 / 2 / 1 | 4.588 / 139 / 352 / 13.839 | 47 | 60 |

\* In Saison 28 lagen dort noch 1,53 Millionen € in der Kasse. Nach dem Aufstieg in die Regionalliga wurde die Nachfolgerin als Trainerin zweimal entlassen;
die Kasse blieb beim alten Verein.

**Was das zeigt**

1. **Gut führen lohnt sich.** Aus derselben Bezirksliga steht „klug“ nach 20 Saisons in Liga 7, „mittel“ in 6, „schlecht“ in 2.
2. **Schlecht führen ist ein Kreisel, kein Absturz mit Ende.** 48 Vereine in 30 Jahren, jedes Mal wartet sofort der nächste, und außer der
   Liga bleibt keine Folge. Das ist der Grund für PM-08 (Ruf).
3. **Auf- und Abstiege gibt es genug.** Je Karriere 1 bis 7 Aufstiege und 2 bis 7 Abstiege.

## Nach 5 Saisons

| Bereich | Befund |
|---|---|
| Wirtschaft | knapp und spannend: In Liga 1 bis 5 entscheidet jede größere Ausgabe über den nächsten Ausbau |
| Personal | erster Trainerwechsel, Präsidium einmal neu besetzt |
| Verein | Start in der Bezirksliga: 17 Bauten bei „klug“, 16 bei „mittel“, 0 bei „schlecht“ |
| Spielgefühl | 27 bis 51 verschiedene Anliegen waren in den ersten drei Saisons neu. In Saison 5 sind 89 bis 100 % schon bekannt; nur wer gerade aufgestiegen war, sah mehr Neues |
| Technik | 228 bis 426 KB |

**Urteil:** Hier ist der Modus am stärksten.

## Nach 10 Saisons

| Bereich | Befund |
|---|---|
| Wirtschaft | in Liga 5 erste Polster, in Liga 9 weiter knapp |
| Personal | Ehemalige und erste Söhne tauchen auf |
| Verein | nach Start in der Bezirksliga sind 21 bis 25 Bauten fertig, neue kommen fast nur mit Aufstieg |
| Spielgefühl | 91 bis 100 % der Anliegen bekannt. Die meisten der 9 bis 13 Geschichten liefen schon drei- bis viermal |
| Technik | 286 bis 450 KB |

**Urteil:** Der Schreibtisch wird zur Gewohnheit. Genau hier müssten Wahlen und späte Folgen einsetzen.

## Nach 20 Saisons

| Bereich | Befund |
|---|---|
| Wirtschaft | bei gutem Lauf bleibt jedes Jahr gut die Hälfte der Einnahmen übrig, ohne Aufgabe |
| Personal | Legenden, mehrere Söhne, erste Todesfälle |
| Verein | alles gebaut, was die Liga erlaubt |
| Spielgefühl | neu ist fast nur noch, was ein Ligawechsel mitbringt |
| Technik | 380 bis 627 KB |

**Urteil:** Die Welt altert schön, der Präsident hat aber immer weniger zu entscheiden.

## Nach 30 Saisons

| Bereich | Befund |
|---|---|
| Wirtschaft | in Liga 6 und höher 122.000 € bis 1,6 Millionen €, wenn nicht gerade der Verein gewechselt wurde |
| Personal | der erste Präsident ist seit 4 bis 16 Saisons weg, sein Nachfolger steht an der Linie. Dazu 7 bis 22 Legenden bei „klug“ und „mittel“ |
| Verein | bis zu 33 Bauten |
| Spielgefühl | **kein Präsidentenmodus mehr**: In 15 von 16 Läufen endete er nach 14 bis 26 Saisons, im sechzehnten war die Figur 80, und dann ist Schluss |
| Technik | 429 bis 774 KB (größter Wert aus der ersten Reihe) |

**Urteil:** Ab hier spielt man ein anderes Spiel als das, das man begonnen hat.

## Wirtschaft im Einzelnen

Mittlere Jahreswerte (Median) aus den sechs Läufen „klug“ und „mittel“, je Liga.

| Liga | Saisons gemessen | Einnahmen | Ausgaben | davon bleibt | Größte Einnahmen | Größte Ausgaben |
|---|---:|---:|---:|---:|---|---|
| 1 Freizeitliga | 15 | 3.917 | 2.738 | 18 % | Beiträge, Jugendentschädigung | Ausbau, Trainer |
| 2 Kreisklasse C | 8 | 20.750 | 17.606 | 13 % | Beiträge, Zuschuss | Verein und Jugend |
| 3 Kreisklasse B | 16 | 29.476 | 30.210 | 4 % | Beiträge, Getränke | Verein und Jugend |
| 4 Kreisliga A | 23 | 39.357 | 27.147 | 32 % | Beiträge, Getränke | Verein und Jugend |
| 5 Bezirksliga | 27 | 62.433 | 50.705 | 7 % | Beiträge, Getränke | Verein und Jugend, Ausbau |
| 6 Landesliga | 29 | 100.263 | 70.638 | 15 % | Beiträge, Getränke, Eintritt | Verein und Jugend, Ausbau |
| **7 Verbandsliga** | 21 | 150.105 | 67.993 | **55 %** | Getränke, Eintritt | Verein und Jugend |
| **8 Oberliga** | 17 | 219.488 | 100.360 | **54 %** | Eintritt, Getränke | Verein und Jugend |
| 9 Regionalliga | 24 | 652.803 | 620.387 | −3 % | Eintritt, Getränke | **Gehälter** (rund 450.000) |

Drei Schlüsse:

- **Liga 1 bis 6 stimmt.** Es bleibt wenig, und was bleibt, wird verbaut.
- **Liga 7 und 8 sind zu reich.** Verbaut ist schon alles, Gehälter gibt es noch kaum. Hier wächst die Kasse ohne Ende.
- **Liga 9 ist die harte Kante.** In der Mitte fressen die Gehälter alles; wer sie im Griff hat, behält auch dort bis zu 60 %. In einem Lauf zahlte der Vorstand vier Saisons nacheinander 266.000 bis 292.000 € dazu (F-06).

Liga 10 bis 12 hat keiner der Läufe erreicht. Darüber gibt es hier **keine** Messung.

## Abwechslung im Einzelnen

Nur die Jahre als Präsident gezählt.

| Karriere | Jahre im Amt | Anliegen | je Saison | verschiedene | neu in S1–3 | S4–10 | ab S11 |
|---|---:|---:|---:|---:|---:|---:|---:|
| klug, Freizeitliga | 23 | 1.262 | 55 | 55 | 27 | 6 | 22 |
| klug, Bezirksliga | 23 | 1.556 | 68 | 69 | 37 | 21 | 11 |
| klug, Regionalliga | 14 | 1.053 | 75 | 58 | 32 | 26 | 0 |
| mittel, Freizeitliga | 23 | 1.389 | 60 | 72 | 28 | 27 | 17 |
| mittel, Bezirksliga | 24 | 1.643 | 68 | 66 | 51 | 14 | 1 |
| mittel, Regionalliga | 23 | 1.556 | 68 | 75 | 39 | 29 | 7 |
| schlecht, Bezirksliga | 26 | 1.742 | 67 | 51 | 32 | 13 | 6 |

- Ein einzelnes Anliegen kommt bis zu sechsmal **in derselben Saison** (Ruhezeit: fünf Wochen).
- „Ab S11 neu“ hängt am Ligawechsel: Die Freizeitliga-Karrieren stiegen erst spät auf und sahen dann neue Themen.
- Jede der 9 bis 13 erlebten Geschichten läuft bis zu 12-mal je Karriere.

## Technik

| Messwert | Ergebnis |
|---|---|
| Fehler | 0 in 480 Saisons |
| Laden eines Spielstands | 2 bis 7 ms |
| Rechenzeit je Saison, alle Spiele aller Ligen | 1 bis 41 Sekunden, meist 3 bis 8 |
| Größter Spielstand | 805 KB in Saison 23, 774 KB nach 30 Saisons (zwei Läufe aus der ersten Reihe) |
| Größte Blöcke im Stand mit 774 KB | Spieler 179, Rückblicke 150, Auszeichnungen 66, Ligen 62, Trainer-Auszeichnungen 54 KB |
| Gleicher Samen, zweimal gerechnet | gleicher Endstand (verglichen: sieben Karrieren) |

## Was der Auftrag befürchtet, und was davon stimmt

| Befürchtung | Befund |
|---|---|
| Inflation | nein, Preise und Löhne hängen an der Liga, nicht an der Zeit |
| unbegrenztes Geld | **ja, in Liga 7 und 8**; in Liga 9 durch den Ausgleich des Vorstands |
| Spirale nach unten | ja bei „schlecht“, aber mit Auffangen in Liga 1 und 2; niemand bleibt stecken |
| Alterung der Spieler | funktioniert; der Kader bleibt im Schnitt zwischen 24 und 33 Jahren |
| Kader zu stark oder zu schwach | nein, er folgt der Liga auf wenige Punkte genau |
| Datenmenge | wächst gleichmäßig; Grenze erst bei drei Plätzen mit alten Ständen |
| Ereignisse widersprechen sich | keiner gefunden, aber auch nur stichprobenartig gelesen |
| Langeweile | ab etwa Saison 10 wahrscheinlich, siehe Abwechslung |

# Teil B – Gedankenspiel mit den neuen Systemen

**Ab hier ist nichts gerechnet.** Drei Verläufe zeigen, ob die Pakete zusammen eine Geschichte ergeben und wo sie sich in die Quere kommen könnten.

## Szenario 1: Der Aufsteiger

| Saison | Verlauf | Pakete |
|---:|---|---|
| 1–5 | Start in der Bezirksliga, alles Geld in die Mannschaft, zwei Aufstiege in Folge. Kasse verstimmt | 07 |
| 6–10 | Landesliga, Sponsoren drängen. Erste Wahl mit Gegner: „Wir werden ein Kaufverein.“ Knapp gewonnen | 06, 20 |
| 11–20 | Verbandsliga. Die Tribüne ist marode, weil immer der Kader Vorrang hatte. Sperrung, Sanierung frisst zwei Jahre Überschuss | 11, 19 |
| 21–30 | Der Vize übernimmt, erbt Baustelle und Ruf. Beiname des Vorgängers: „Immer weiter, nie zurück“ | 01, 16 |

**Geprüft:** Erfolg erzeugt Gegner und Kosten, aber er lohnt sich weiter. **Gefahr:** Sanierung und Aufstieg gleichzeitig. Deshalb höchstens eine Krise.

## Szenario 2: Der Dorfverein

| Saison | Verlauf | Pakete |
|---:|---|---|
| 1–5 | Kreisliga A, viel Ehrenamt, Jugend zuerst. Eine 12-Jährige will aufhören und bleibt | 09 |
| 6–10 | Wiederwahl per Handzeichen. Ruf „Jugendverein“, mehr Mitglieder, mehr Talente | 06, 12, 20 |
| 11–20 | drei eigene Spieler in der Ersten, einer wird Legende und danach Jugendleiter | 15 |
| 21–30 | Die 12-Jährige von damals führt den Verein. Legendenspiel zum Jubiläum | 01, 15, 17 |

**Geprüft:** Der Weg ist ohne einen einzigen Aufstieg erzählenswert. **Gefahr:** zu harmonisch. Es braucht ab und zu einen Nachbarn mit Geld (PM-14).

## Szenario 3: Der Scheiternde

| Saison | Verlauf | Pakete |
|---:|---|---|
| 1–3 | vier Trainer in zwei Jahren, Merkmal „Trainerfresser“ | 08, 13 |
| 4–8 | abgewählt. Nur noch ein Angebot, eine Liga tiefer. Gute Trainer sagen ab | 08 |
| 9–15 | Ruhe, Geduld mit einem jungen Trainer, langsam kommt Vertrauen zurück | 07 |
| 16–22 | Der alte Verein ruft an. Dort sitzt inzwischen der Mann im Präsidium, der einen damals gestürzt hat | 02, 06 |

**Geprüft:** Scheitern wird zur Geschichte statt zum Kreisel. **Gefahr:** zu lange Strafe. Der Ruf muss in fünf bis acht Jahren heilen können.

## Was sich gegenseitig stören könnte

| Zusammentreffen | Lösung |
|---|---|
| Wahl und Misstrauensantrag im selben Jahr | im Wahljahr kein Antrag |
| Sanierung und Aufstieg mit Lizenzauflagen | marode zählt für die Lizenz als vorhanden, mit Frist |
| Treue Köpfe nehmen Anliegen ab, Schreibtisch wird leer | Nur eines im Monat, und nie eine Geschichte |
| Ruf des Präsidenten und Ruf des Vereins | einer wandert mit, der andere bleibt; nie beide in derselben Zeile |
| Gedächtnis wird nach 30 Jahren unübersichtlich | „Wichtig“ zeigt nur Gewicht 3 |

## Zielwerte für die Nachmessung

| Wert | Heute | Ziel |
|---|---:|---:|
| Jahre als Präsident in 30 Saisons | 14 bis 26 | 30, wenn man will |
| Überschuss in Liga 7 und 8 | 54 bis 55 % | 15 bis 30 % |
| Wiederholung desselben Anliegens in einer Saison | bis 6-mal | höchstens 1-mal |
| Folgen, die nach mehr als einer Saison eintreten, je Karriere | fast keine | mindestens 15 |
| Vereine des schlechten Bots in 30 Saisons | 48 | unter 20 |
| Amtsträger aus der eigenen Jugend | 0 | mindestens 2 |
| Spielstand, größter Wert | 805 KB | höchstens 500 KB |
