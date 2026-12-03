# FIS 2.0 – Diagnose nach Schritt 6: Woran endet ein Ballbesitz?

Stand 2026-12-03. Nutzerauftrag „Messung“. Reine Messung, kein Spielcode geändert. Skript `scripts/qa-poss.mjs` (liest nur, wie
`qa-fis`), je Format 60 Spiele ausgewogen gegen ausgewogen (Kader und Seeds wie `qa-fis` Test B). Ballbesitz = Eintrag in
`m.log.poss` (Wechsel zählt nach 0,7 s, Standard nach Pfiff). Ursache je Besitz DERIVED, Reihenfolge der Prüfung im Skriptkopf.
Werte: Anteil aller Ballbesitze in %, Mittel über die Spiele, Standardfehler 0,2–0,8.

## Ergebnis Basis (heutiger Stand, alle Schalter aus)

| Ende | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Tor + Abschluss | 34,0 | 28,7 | 25,2 | 22,9 |
| Ball frei (ohne Zweikampf, ohne Abfangen) | 20,8 | 23,0 | 22,7 | 25,7 |
|  davon < 1 s nach eigener Berührung (Annahme oder Führen, siehe Teil 2) | 11,1 | 9,1 | 7,0 | 8,2 |
|  davon ohne eigene Berührung (Besitz durch Torwart, Abfangen, Tackling) | 5,5 | 7,0 | 6,6 | 5,9 |
|  davon eigener Pass unterwegs (abgefälscht, Streuung) | 3,5 | 5,4 | 7,4 | 9,2 |
| Aus (letzte Berührung eigene) | 20,2 | 20,4 | 22,7 | 13,9 |
|  davon Pass ohne Ziel | 7,9 | 4,8 | 5,0 | 1,5 |
| Pass abgefangen | 18,4 | 16,0 | 16,2 | 16,7 |
| Zweikampf verloren | 2,1 | 5,5 | 7,0 | 9,1 |
| Annahme verpatzt (Ereignis) | 1,8 | 2,3 | 1,7 | 1,8 |
| Abseits / Foul / Torwart / sonst | 2,6 | 4,0 | 4,5 | 9,9 |

Besitze ohne einen einzigen Pass: 31–33 % in allen Formaten. Ø Dauer 3,6 s (5er) bis 6,5 s (Großfeld).

Pässe nach Art (Anteil aller Pässe · angekommen):

| Format | flach | steil | hoch | Flanke | ohne Ziel |
|---|---|---|---|---|---|
| 5er | 78 % · 79 % | 3 % · 70 % | 5 % · 84 % | 5 % · 27 % | **10 % · 4 %** |
| 7er | 82 % · 78 % | 3 % · 71 % | 3 % · 73 % | 6 % · 38 % | 5 % · 9 % |
| 9er | 69 % · 79 % | 9 % · 66 % | 6 % · 81 % | 10 % · 34 % | 6 % · 13 % |
| Großfeld | 72 % · 80 % | 10 % · 62 % | 9 % · 74 % | 6 % · 33 % | 4 % · 32 % |

Abgefangene Pässe gegen alle Pässe (Großfeld): Gegner am Passgeber 2,9 m (alle 3,7), am Ziel 6,3 m (alle 7,8), Länge gleich (19 m).
Abgefangen wird also kaum öfter, wenn das Ziel gedeckt war – die Wahl des Ziels erklärt die Ballverluste nur zum kleinen Teil.

## Mit Wahrnehmung (`PERCEPTION.on`)
Alle Anteile innerhalb von 2 Standardfehlern gleich wie die Basis (einzige Bewegung: 5er Pässe „ohne Ziel“ 10 → 13 %).
Das bestätigt Schritt 6 Teil 2: Die Passentscheidung ist nicht der Engpass.

## Folgerung (abgeleitet aus der Messung)
1. **Ballsicherung nach eigener Berührung** (in Teil 2 korrigiert: fast immer beim Führen, nicht bei der Annahme) ist die größte einzelne Lücke: 7–11 % aller Besitze enden in der ersten Sekunde nach einer
   eigenen Annahme, ohne dass ein Zweikampf oder Annahmefehler gezählt wird – der Ball springt weg und der Gegner nimmt ihn.
   Dazu 6–7 % „ohne eigene Aktion“ (Besitz bestätigt, dann frei, bevor jemand handelt).
2. **Pässe ohne Ziel**: 4–10 % aller Pässe, auf dem Kleinfeld fast nie angekommen (4–13 %), auf dem 5er 8 % aller Besitze enden
   damit im Aus. Ob das gewollte Befreiungsschläge oder Notpässe ohne Anspielstation sind, trennt die Messung noch nicht.
3. Abschluss beendet ein Viertel bis ein Drittel aller Besitze – Besitze sind kurz, weil früh geschossen wird; das ist Spielstil
   und kein Fehler, solange Tore und xG im Zielband liegen.

## Nächster Schritt (Vorschlag)
Je eine Unterdiagnose, wieder nur messend: (a) Was passiert in der Sekunde nach der Annahme (Abstand Ball–Spieler, nächster
Gegner, Ballgeschwindigkeit nach der Berührung)? (b) Woher kommen Pässe ohne Ziel (Befreiungsschlag, Abstoß, Notpass ohne
Anspielstation)? Danach eine Schicht mit Schalter an der Stelle mit dem größten Anteil.

## Teil 2: Unterdiagnosen (Nutzerauftrag „Ok weiter“, 2026-12-03)

Korrektur zu Teil 1: Das Ereignis `touch` kommt bei jeder Berührung, auch beim Führen. Teil 2 trennt Annahme (vorher hatte ein
anderer den Ball) und Führen (eigene Berührung). Dieselben 60 Spiele je Format, nur Messung.

**(a) Verlust < 1 s nach eigener Berührung**

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Ballbesitze, die so enden: beim Führen / nach Annahme | 10,0 / 1,1 % | 8,3 / 0,8 % | 6,5 / 0,5 % | 7,7 / 0,4 % |
| Gegner < 2 m bei der Berührung: diese Fälle / alle Berührungen | 78 / 57 % | 79 / 47 % | 75 / 41 % | 71 / 35 % |
| Zeit von der Berührung bis zum Verlust | 0,2 s | 0,2 s | 0,2 s | 0,2 s |
| Beim Verlust: eigener Spieler / Gewinner vom Ball | 1,0 / 0,6 m | 0,9 / 0,5 m | 1,1 / 0,5 m | 1,0 / 0,5 m |

Die Annahme ist sicher. Verloren wird der Ball beim **Führen direkt in einen Gegner hinein**: Der Ballführende legt sich den Ball
vor, ein Gegner steht schon in Reichweite, ist näher am Ball und nimmt ihn ohne Zweikampf-Ereignis mit (`actions.js dribbleTouch`
nimmt den nächsten Spieler am Ball; `shielded` schützt nur bis 1,1 m Abstand Ballführer–Ball, und auch dann nur mit einer
Chance nach Technik gegen Zweikampf). Das ist der bekannte Mechanismus „Gewühle“ (`STEAL_CALM`, Gameplay 2.0 Punkt 19), der
schon einmal halbiert wurde. Er ist der Sache nach ein verlorener Zweikampf, wird aber nicht als solcher gezählt.

**(b) Pässe ohne Ziel**

| Herkunft | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Befreiungsschlag (gewollt, `ai/decide.js`) | 63 % | 75 % | 67 % | 55 % |
| Notpass bedrängt (Gegner < 2,2 m, kein Mitspieler gefunden) | 24 % | 11 % | 15 % | 15 % |
| Notpass ohne Bedrängnis | 1 % | 4 % | 10 % | 15 % |
| Standard, Flanke, Torwart | 12 % | 10 % | 7 % | 15 % |

Pässe ohne Ziel sind überwiegend gewollte Befreiungsschläge – kein Fehler der Entscheidung, sondern Spielstil (auf dem 5er führt
das oft ins Aus).

## Folgerung Teil 2 (abgeleitet)
Die größte einzelne Lücke ist eine **Entscheidung beim Führen**: Der Ballführende dribbelt weiter, obwohl ein Gegner schon in
Reichweite steht, statt abzuspielen, abzudrehen oder den Ball abzuschirmen (Kompendium: Ball sichern unter Druck). Das betrifft
7–11 % aller Ballbesitze. Vorschlag für die nächste Schicht (Schalter, aus, je ein Parameter gemessen): Wer führt und einen Gegner
vor sich in Reichweite hat, entscheidet neu – Ablage, Abdrehen oder Abschirmen – statt den Ball in den Gegner vorzulegen.
