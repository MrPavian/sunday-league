# Master-Test, Teil 1: Plan (ROADMAP 71, Audit Punkt 15)

Nutzerwunsch vom 2026-12-23: „Mache am Ende des Audits nochmals einen Master Test, alle Auswirkungen, alle Tests. Eine Art Betatest aller
Funktionen, alles kreuz und quer testen. So genau wie möglich, so differenziert wie es geht.“ Die Bauabschnitte P0 bis P3 des Audits sind durch.

## Regeln

- Der Test ändert nichts am Spiel. Er endet mit einer Mängelliste nach Schwere. Behoben wird danach, Stück für Stück, größere Eingriffe nur mit
  Nutzer-OK.
- Maßstab bei den Ergebnissen ist die ganze Verteilung, nicht der Durchschnitt: knappe Spiele, torreiche Spiele, Siege von Außenseitern. Die
  heutige Verteilung ist die Vorgabe.
- Verglichen wird mit Version 173 (`06c54f0`, der Stand vor den meisten Audit-Umbauten; geprüft wird Version 174) und mit echten Daten aus den Quellen der
  Dokumente `TAKTIK-KERN-01` bis `32`.
- Kleine Plätze werden für sich bewertet. Echte Vergleichsdaten gibt es dort kaum. Maßstab ist dann, ob das Spiel stimmig ist: Jede Spielweise ist
  brauchbar, jeder Befehl wirkt wie angekündigt, und nichts sieht falsch aus.
- Jede Zahl nennt Platz, Zahl der Spiele und Unsicherheit. Auffälligkeiten werden mit neuen Startwerten bestätigt, bevor sie als Mangel gelten.

## Teile und Reihenfolge

| Nr. | Teil | Womit | Fertig, wenn |
|---|---|---|---|
| 1 | Alle automatischen Prüfungen | 369 Testdateien, 4 Browser-Prüfungen (hoch, quer, klein, Rechner), `scripts/determinism.mjs`, `scripts/longrun.mjs` | alles grün oder als Mangel notiert |
| 2 | Kennzahlen heute gegen Version 173, alle acht Plätze | `scripts/match-audit.mjs`, `verteilung.py`: Tore, Schüsse, Ecken, Paraden, Fouls, Karten, Abseits, Pässe, Ballbesitz, Laufwege, Verletzungen, Ergebnisse, Außenseiter | jede Änderung ist gewollt oder als Mangel notiert |
| 3 | Kreuz und quer: jede Spielweise gegen jede, je Platz; Systeme; Trainerbefehle; Wetter; Unterzahl | `scripts/tactics-matrix.mjs`, `orders-check.mjs`, `weather-audit.mjs`, `stil.py` | keine Spielweise ist nutzlos oder unschlagbar, jeder Befehl wirkt in die angekündigte Richtung |
| 4 | Jeder Schalter des Audits einzeln aus (Großfeld) | Messwerkzeug mit gesetzten Schaltern, gleiche Startwerte | je Schalter ist klar, was er bewirkt; Schalter ohne Wirkung stehen auf der Streichliste |
| 5 | Karriere über mehrere Saisons in allen Ligen, alte Spielstände, Speichern in jedem Zustand | `scripts/longrun.mjs`, `qa-career.mjs`, `qa-league.mjs`, Spielstände älterer Versionen | keine Abbrüche, Kasse und Kader bleiben im Rahmen |
| 6 | Durchspielen von Hand: alle Bildschirme und 3D-Szenen, Texte Deutsch und Englisch, Animationen, Ton, Barrierefreiheit | Bildschirmfotos und Filme aus dem Browser, jeder Platz, Tag und Abend, Wetter | jede Auffälligkeit steht mit Bild in der Liste |
| 7 | Rechenzeit, Speicher, Ruckeln | Grafik-Budget je Platz, Speicher über mehrere Spiele, Zeit je Spielschritt | nicht schlechter als Version 173 oder begründet |
| 8 | Testdateien, die Ereignisse nie leeren (Audit 15 h) | Liste unten | je Datei geklärt; Änderungen nur mit Nutzer-OK |
| 9 | Bericht | Mängelliste nach Schwere, Vorschlag zur Reihenfolge | Nutzer entscheidet |

Den Test auf einem echten Android-Gerät macht der Nutzer.

## Bereits bekannte Auffälligkeiten, die hier geprüft werden

- Großfeld: Mauern und Flügelspiel etwas zu schwach (je rund −0,3 Tore je Spiel).
- Großfeld: Angriffe durch die Mitte 66 % (echt 20), Angriffe über außen zu harmlos.
- Ecken auf dem Großfeld: Abwehr zuerst am Ball 28 % (echt 54), Torwart 29 % (echt 12).
- Schüsse aufs Tor 49 % (echt 33), Schüsse aus spitzem Winkel 3 % (echt 18), Direktspiel 39 % (echt 21).
- Zufallstore 37 % (echt 47), Eingriffe des Videobeweises 0,10 je Spiel (echt 0,36).
- KI-Trainer wechseln rund 3-mal statt 4,6-mal, keine taktischen Wechsel.
- Kleine Plätze: Bei Ecken stehen zwei Abwehrspieler am ersten Pfosten auf demselben Fleck. Zeitpunkt der Wechsel dort nie gemessen.

## Testdateien, die Ereignisse nie leeren (Stand 2026-12-27: 19)

`ballannahme`, `deeppass`, `duels27`, `escort_jitter`, `fitness`, `freekick_rules`, `getup`, `incident_obstacles`, `incidents`, `incidents_hall`,
`knocks`, `natcoach`, `police_look`, `rudel`, `setpiece_gestures`, `spacing`, `storm_shelter`, `switches`, `system_switch`. Ob die Datei ganze Spiele
spielt und es dort etwas ändert, wird einzeln geprüft.
