# 10 – Qualitätssicherung

## Was geprüft wurde und was nicht

| Geprüft, wirklich gelaufen | Nicht geprüft |
|---|---|
| 16 Karrieren über 30 Saisons, drei Spielweisen, drei Startligen, ein Lauf auf „hart“ | ganze Karriere in 3D oder von Hand |
| Speichern und Laden in jeder Saison | Android-Gerät |
| Seitenlängen im Browser, Handy-Größe | Bedienung durch echte Spieler |
| Fundstellen im Code | ob die Vorschläge Spaß machen: Das zeigt erst ein gebautes Paket |

Alle Aussagen über **neue** Systeme sind Konzept. Zu ihnen gibt es noch keine Messung.

## Grundsätze

1. Vorhandene Tests werden nicht abgeschwächt. Zufallswerte, Grenzen und Zeiten ändern sich nur mit Zustimmung des Nutzers.
2. Jedes Paket: erst Messung des alten Stands, dann Schalter aus, dann Messung mit Schalter an.
3. Mit Schalter aus ist alles **bitgleich** wie vorher (gleicher Spielstand nach zehn Saisons).
4. Der Präsidentenmodus darf Trainer- und Spielertrainerkarrieren nicht verändern.
5. Alles läuft über GitHub („CI“), zuerst auf dem Testzweig.

## Prüffälle

### Normal

| Fall | Erwartung |
|---|---|
| Neue Karriere als Präsident, eine Saison | wie heute, keine Fehler |
| Amtsübergabe an Kind, Vize, Legende, Fremde | Modus läuft weiter, Trainer bleibt |
| Wahl ohne Gegner, mit Gegner, verloren | drei verschiedene Folgen |
| Zehn Saisons Präsidium | Treue bewegt sich, mindestens ein Rücktritt beim rücksichtslosen Bot |
| Vormerkung über drei Saisons | kommt im richtigen Jahr, nennt die Ursache |

### Grenzfälle

| Fall | Erwartung |
|---|---|
| Kein Kandidat fürs Amt | jemand von außen, nie ein leeres Amt |
| Kandidat verletzt, im Kader, gesperrt | entscheidet sich: Spieler bleiben oder Amt |
| Nachfolger hat denselben Namen | Kennung zählt, nicht der Name |
| Kader aus 11 Mann, der Nachfolger spielt mit | bleibt spielbar |
| Liga mit 10 und mit 20 Vereinen | Fristen in Wochen stimmen in beiden |
| Freizeitliga | keine Wahl, kein Druck, trotzdem etwas zu tun |
| 1. Liga | Beträge wachsen mit (F-01, F-07) |
| Abwahl in der letzten Woche | genau ein neuer Verein, kein doppelter Saisonwechsel |
| 60 Saisons | Jahreszahlen, Alter, Nummern laufen nicht über |

### Fehlerfälle

| Fall | Erwartung |
|---|---|
| Vormerkung zeigt auf unbekannte Kennung | still beendet, Eintrag im Fehlerprotokoll |
| Person im Gedächtnis ohne Datensatz | Name aus dem Eintrag, sonst „jemand aus dem Verein“ |
| Feld fehlt ganz | `migrate` ergänzt es |
| Speicher voll | Sicherung opfern wie heute, Hinweis an den Spieler |
| Import eines fremden oder kaputten Stands | abgelehnt, alter Stand unberührt (SAV-03) |

### Saisonwechsel und Neustart

- Speichern und Laden **vor** und **nach** jedem Haken `nextSeason`: gleiches Ergebnis.
- Schließen mitten in Wahl, Krise, Abschied: danach derselbe Bildschirm, nichts doppelt gebucht.
- Ein Anliegen beantwortet, neu geladen: nicht noch einmal offen.

### Alte Spielstände

Ein kleiner Satz echter Stände aus verschiedenen Versionen, je Startart einer: Spielertrainer, Trainer, Präsident, dazu einer mit Abwahl und einer
mit mehreren Ären. Jeder wird geladen, zwei Saisons gespielt, gespeichert und wieder geladen. Diese Stände liegen dann als Testdaten im Projekt.

### Gleichzeitiges, Abbrüche, Wiederholung

| Fall | Erwartung |
|---|---|
| Zwei Folgen, Krise und Wahl in einer Woche | Reihenfolge nach [06](06_EVENT_SYSTEM.md), nichts geht verloren |
| Karte geöffnet und weggetippt | keine Wirkung, kein Abend verbraucht |
| Zweimal schnell getippt | eine Wirkung |
| Dieselbe Kette zweimal | zweite Textfassung oder gar nicht |

### Lange Läufe

| Lauf | Wo | Dauer |
|---|---|---|
| 3 Saisons, drei Spielweisen | jeder Push | rund 1 Minute |
| 30 Saisons mit Amtsübergabe | von Hand vor dem Einschalten | 2 bis 5 Minuten je Karriere, vier gleichzeitig |
| 60 Saisons mit drei Präsidenten | einmal je Stufe | rund 10 Minuten |

Das Werkzeug dafür gibt es schon (Arbeitszweig `arbeitsstand`, `praeslang.mjs`). Mit PM-01 sollte eine aufgeräumte Fassung nach `scripts/` wandern.

## Feste Grenzen

Wird eine davon gerissen, geht das Paket nicht an.

| Messwert | Heute | Grenze |
|---|---|---|
| Fehler im langen Lauf | 0 | 0 |
| Spielstand nach 30 Saisons | 429 bis 774 KB | nach PM-03 höchstens 500 KB |
| Laden | 2 bis 7 ms | höchstens 20 ms |
| Mehr Rechenzeit je Woche | – | höchstens 5 ms |
| Kasse der ersten fünf Saisons, mittlerer Bot | Messung | ±5 %, außer das Paket soll sie ändern |
| Torverteilung und Außenseitersiege | heutige Messung | unverändert |
| Abwahlen und Entlassungen, kluger Bot | 0 bis 6 in 30 Saisons | nicht mehr als heute |
| Seite „Diese Woche“ | 10 Bildschirme („Du“) | höchstens 3 |
| Anteil schon bekannter Anliegen ab Saison 10 | 91 bis 100 % | messbar niedriger, oder mit neuer Textfassung |

## Regression: andere Spielarten

- Spielertrainer und Trainer: je 10 Saisons mit gleichem Samen, Prüfsumme des Spielstands vor und nach dem Paket.
- Spiel selbst: die vorhandenen Vergleichsspiele (golden) müssen unverändert bleiben; kein Paket hier fasst `src/sim` an.
- Browserprüfung `kurz` plus eigener Gang durch Wahl, Abschied und Präsidium, auf Deutsch und Englisch.

## Balancing

Drei Bots als Maßstab: **klug** (beste Folge, baut früh), **mittel** (zufällig, mit Polster), **schlecht** (spart am Trainer, lässt alles liegen).

| Frage | Gut, wenn |
|---|---|
| Lohnt es sich, gut zu spielen? | klug steht nach 20 Saisons im Mittel drei Ligen über schlecht |
| Ist Scheitern ein Weg? | schlecht kann weiterspielen und sich erholen |
| Gibt es einen Trick? | keine einzelne Antwort ist immer die beste; kein Geld ohne Gegenleistung |
| Wird es irgendwann egal? | auch nach Saison 15 gibt es jede Saison eine Entscheidung, die mehr als zehn Prozent der Jahreseinnahmen bewegt |
