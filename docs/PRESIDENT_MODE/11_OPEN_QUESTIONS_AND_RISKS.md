# 11 – Offene Fragen und Risiken

## Entscheidungen, die nur der Nutzer treffen kann

| Nr. | Frage | Meine Empfehlung | Betrifft |
|---:|---|---|---|
| 1 | Darf man durch eine **Wahl** das Amt verlieren, obwohl die Ergebnisse stimmen? | Ja, aber nur mit Grund und Vorwarnung. **So gebaut 2027-01-02, noch ausgeschaltet** | PM-06 |
| 2 | Nach einer verlorenen Wahl: sofort neuer Verein oder ein Jahr als einfaches Mitglied? | neuer Verein wie heute, das Jahr später als Wahlmöglichkeit. **So gebaut 2027-01-02 (ohne das Jahr), noch ausgeschaltet** | PM-06, 08 |
| 3 | Soll der **Ruf** über einen Vereinswechsel mitkommen? | Ja | PM-08 |
| 4 | Sollen Gebäude **altern**? Das kostet reiche Vereine Geld | Ja, mit höchstens einem Thema je Saison | PM-11 |
| 5 | Soll der Ausgleich durch den Vorstand auf „normal“ **begrenzt** werden? | Ja, aber als Betrag je Saison (sechs mittlere Heimspiele). Eine Anzahl hilft nicht: Ein einziger Zuschuss gleicht auch das größte Minus aus. **Entschieden 2027-01-02: eingeschaltet, ab der Regionalliga** | F-06, PM-12 |
| 6 | Trainerlöhne ab der Regionalliga auf den vorgesehenen Stand heben? | Ja, mit Messung der Kasse. **Entschieden 2027-01-02: eingeschaltet** | F-01 |
| 7 | Gelten neue Regeln auch für **laufende** Karrieren? | Nachfolge, Lage und Gedächtnis ja; Wahl und Sanierung erst ab der nächsten Saison | alle |
| 8 | Sollen Präsidium und Gegner auch **unangenehm** sein dürfen? | Ja, im Ton des Spiels | PM-06, 07 |
| 9 | Zuerst 90 umsetzen oder zuerst 91 prüfen? | Schritt 1 und 2 aus [09](09_IMPLEMENTATION_ROADMAP.md) bauen, dann 91 prüfen, dann die gemeinsame Grundlage | 90, 91 |

## Was ich nicht beurteilen kann

| Lücke | Warum | Wie sie zu schließen ist |
|---|---|---|
| Macht es nach 20 Stunden noch Spaß? | Bots haben keinen Spaß | Urteil des Nutzers nach Schritt 1 und 2 |
| Wie lange dauert eine Saison von Hand? | nicht gemessen | beim nächsten Spielen auf die Uhr sehen |
| Wie viele lesen die Texte wirklich? | keine Nutzungsdaten, und es soll keine geben | nachfragen |
| Verhalten auf einem alten Handy mit großem Spielstand | kein echtes Gerät hier | Gerätetest (ROADMAP 15) |
| Genaue Obergrenze des Speichers in der App | je Gerät verschieden, etwa 5 MB sind üblich | PM-03 hält genug Abstand |

## Grenzen der Messungen

- Die Läufe nutzen das **Schnellmodell** für alle Spiele. Die 3D-Spiele können anders ausgehen.
- Mein Testspieler holt keine Spieler, ändert keine Eintrittspreise und spielt keine Pokalspiele von Hand. Ein Mensch steht sportlich eher besser da.
- Sieben Karrieren mit den richtigen Pachtregeln, neun frühere ohne. Für Häufigkeiten genügt das, für feine Balance nicht.
- Die erste Zählung der Anliegen war falsch: Nach der Amtsübergabe blieb eins liegen und wurde wöchentlich mitgezählt. Das Werkzeug ist berichtigt, die
  Zahlen in 03 und 07 stammen aus dem neuen Lauf.
- Alle Noten in 02 sind Einschätzungen.

## Risiken

| Risiko | Wahrscheinlich | Schlimm | Gegenmittel |
|---|---|---|---|
| **Zu viel auf einmal.** Das Büro hat schon zehn Bildschirme | hoch | hoch | PM-05 zuerst; je Paket höchstens eine neue Karte |
| Alte Spielstände brechen | mittel | sehr hoch | SAV-03 vorziehen, echte alte Stände als Test, Überführen statt Löschen |
| Präsidium nervt, statt zu erzählen | mittel | hoch | Überstimmen kostet kein Geld und keinen Abend; gute Leute nehmen Arbeit ab |
| Wahl wirkt ungerecht | mittel | hoch | Gegner nur mit Grund; Lager vorher sichtbar |
| Spirale ohne Ausweg: kein Geld, schlechte Leute, Abstieg | mittel | mittel | höchstens eine Krise, jede endet, Karriere endet nie |
| Texte reichen nicht, alles wiederholt sich | hoch | mittel | PM-10 vor neuen Systemen; Texte einplanen wie Code |
| Ergebnisse im Spiel verschieben sich | niedrig | hoch | `src/sim` bleibt unberührt; Messung bei PM-13 und PM-14 |
| Ring der 128 Dateien wächst | mittel | mittel | neue Module ohne `career.js`; Zahl im Test festhalten |
| Zu viele Schalter bleiben liegen | mittel | niedrig | je Schritt entscheiden und danach aufräumen (ARC-03) |
| Trainer- und Spielertrainermodus leiden mit | niedrig | hoch | Prüfsummen vor und nach jedem Paket |

## Verworfene Alternativen

| Idee | Warum verworfen |
|---|---|
| Neues Ereignis-Framework für alles | macht 337 vorhandene Ereignisse zu Altlasten, ohne dass der Spieler etwas merkt |
| Datenbank im Gerät statt `localStorage` | löst ein Problem, das PM-03 einfacher löst; neue Fehlerquellen |
| Volle Wirtschaft für alle Vereine | rund 200 Kassen, die niemand sieht |
| Punktzahl am Ende der Amtszeit | führt zu Optimieren statt Erzählen |
| Karriereende durch Pleite oder Abwahl | nimmt genau das weg, worum es geht: die lange Geschichte |
| Vorstand mit sieben Ämtern | sieben Meinungen zu jedem Rasenmäher |
| Umstieg auf TypeScript (im Auftrag erwähnt) | kein Nutzen für den Spieler, großer Umbau |

## Annahmen, auf denen der Plan steht

1. Der Präsident bleibt ein Mensch im Büro und greift nicht ins Spiel ein.
2. Kein Mehrspieler, kein Server, keine Nutzungsdaten.
3. Alle Namen bleiben erfunden.
4. Die Grenzen für Krankheit und Tod aus ROADMAP 79 bleiben.
5. Die Torverteilung von heute ist der Maßstab und wird nicht angefasst.
6. Zwei Abende je Woche bleiben zwei.
