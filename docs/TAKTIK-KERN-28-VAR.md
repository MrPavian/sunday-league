# Taktik-Kern 28: Videoassistent (Audit P2-12d, 2026-12-27)

Nutzerwunsch 2026-12-27: „In höheren Ligen helfen Seitenlinienschiri und 4. Offizieller, ab 2. Liga dann auch der VAR aus.“ Schalter `VAR`
(`src/sim/var.js`), aus = bitgleich wie vorher. Nur mit `m.officials.var`: Karriere ab der 2. Liga (Stufe 11, `src/career/referees.js`).
Test `tests/var.test.js`.

## 1. Vorbild

| | echt | Quelle |
|---|---|---|
| geprüft werden | Tor, Strafstoß, direkte Rote Karte, Verwechslung | [IFAB-Protokoll](https://www.theifab.com/laws/latest/video-assistant-referee-var-protocol/) |
| Zeichen | Finger am Ohr und ausgestreckter Arm, solange geprüft wird; Bildschirm in die Luft gezeichnet vor dem Blick darauf und vor der Entscheidung | wie oben |
| wann unterbrochen wird | wenn der Ball an einer neutralen Stelle ist (keine Mannschaft greift gerade an) | wie oben |
| Prüfungen | 1728 in 306 Spielen = 5,6 je Spiel, die meisten unbemerkt | [DFB, Bundesliga 2018/19](https://www.dfb.de/news/detail/saisonbilanz-video-assistent-verhindert-82-fehlentscheidungen-203872/) |
| Eingriffe | 0,3 bis 0,4 je Spiel | wie oben |
| Dauer | rund 45 s, mit Blick auf den Bildschirm 61 s | [DFB, Fragen und Antworten](https://www.dfb.de/content/video-assistenten-faq) |

Eigene Zahlen für die 2. Liga habe ich nicht gefunden.

## 2. Was er im Spiel prüft

- **Tor:** Hat das Gespann im selben Angriff (höchstens 10 s vorher, kein Standard dazwischen) ein Abseits übersehen, zählt das Tor nicht: Freistoß
  für die Abwehr. Stand der Torschütze beim Pass auf gleicher Höhe (bis 0,5 m), wird geprüft und bestätigt.
- **Foul:** Hat der Schiri im Strafraum oder bei einer Notbremse einen Tritt oder ein gestelltes Bein nicht gesehen, unterbricht er, sobald der Angriff
  vorbei ist, geht zum Bildschirm und gibt Elfmeter, Freistoß oder Rot. Rempler und Trikotzupfer bleiben sein Ermessen.

Die Spieluhr steht dabei. Abstände und Zeiten (Tor 4 s, Foul rund 20 s mit Weg zum Bildschirm) sind Spielwerte.

## 3. Messung

144 gleiche Spiele, Großfeld, KI gegen KI:

| | ohne | mit |
|---|---|---|
| Tore je Spiel | 2,15 | 2,13 |
| Spiele mit 0 oder 1 Tor | 45 | 45 |
| Spiele mit 5 und mehr Toren | 7 | 7 |
| knappe Spiele (höchstens ein Tor Abstand) | 96 | 92 |
| Elfmeter je Spiel | 0,26 | 0,31 |
| Rote Karten je Spiel | 0,056 | 0,062 |

32 Prüfungen (0,22 je Spiel): 18 Tore bestätigt, 6 aberkannt, 8-mal ein Foul nachträglich gepfiffen. Eingriffe also 0,10 je Spiel;
14 von 144 Spielen enden anders als ohne.

Weniger Eingriffe als echt, weil der Schiri im Spiel nur etwas übersehen, aber nichts Falsches pfeifen kann. Unbemerkte Prüfungen gibt es nicht zu
sehen.

## 4. Bild, Ton, Text

- Schiri: Finger am Ohr (Ellbogen seitlich, anderer Arm ausgestreckt), Bildschirmzeichen mit beiden Händen, Gang zum Bildschirm links neben der
  Mittellinie vor der Gegengerade. Die Kamera zeigt ihn, beim Tor erst nach dem Jubel.
- Beim Tor jubeln erst alle, das Netz zappelt beim Einschlag. Zählt es nicht, stöhnen die einen und jubeln die anderen.
- Einblendung, Kommentar, Trainer und Zuschauer reagieren. Tor-Wiederholung und beste Szenen zeigen den Schuss, nicht die Prüfung.
- Wessen Tor aberkannt wurde, der gilt nicht als verunsichert (`src/sim/nerves.js`).
- Grafik mit viertem Offiziellen und Bildschirm: Stadion 95 von 98 Zeichenaufrufen, Großfeld mit Tribüne 113 von 121, Großarena 112 von 121. Die
  E2E-Budgetprüfung läuft ohne Karriere und baut beide nicht auf.

## 5. Offen

- Ein ungesehenes Foul eines Angreifers vor dem eigenen Tor prüft er nicht (1 Tor in 144 Spielen).
