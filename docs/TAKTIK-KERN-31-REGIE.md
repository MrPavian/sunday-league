# Kameraregie (Audit P3-14, erster Teil)

Schalter `CAMERA_PLAN` in `src/render/cameraplan.js`, eingeschaltet mit Nutzer-OK (2026-12-27). In den Einstellungen unter „Spiel“ lässt sie sich
abschalten; bei „Bewegung: Reduziert“ ist sie von selbst aus. Nur Bild: Die Regie liest den Spielstand und ändert ihn nicht, gleicher Startwert ergibt das gleiche Spiel.

## 1. Ausgangslage

Die Kamera folgte immer nur dem Ball. Nach einem Tor blieb sie am Netz, während der Schütze 10 bis 15 m weiter jubelte. Karten und Wechsel gingen im
Bild unter. Bei Ecken an der vorderen Seite stand der Schütze unter der Knopfleiste.

Im Fernsehen wechselt das Bild im Schnitt alle 9 Sekunden, 71 % davon sind harte Schnitte, 87 % der Bilder sind live
([SoccerNet-v2](https://arxiv.org/html/2011.13367v3)). So viel verträgt das Spiel nicht: Die Pausen sind viel kürzer als in echt (Ecke 1,3 s,
Einwurf 1,8 bis 2,6 s, Freistoß 1,6 bis 2,4 s, Torjubel 2,5 s), und der Ball soll zu sehen sein. Es gibt etwa acht Schnitte je Spiel.

## 2. Was die Regie zeigt

| Anlass | Bild | Dauer |
|---|---|---|
| Tor | näher am jubelnden Schützen, unter dem Schriftzug | ab 0,5 s nach dem Tor, bis Zeitlupe oder Anstoß |
| Ecke | Fahne, Strafraum und Tor | bis 1,5 s nach der Ausführung, auf kleinen Plätzen kürzer |
| Freistoß in Tornähe | Ball, Mauer und Tor | bis 1,2 s nach der Ausführung, auf kleinen Plätzen kürzer |
| Karte | Schiedsrichter und Spieler | bis 1,5 s, nur solange der Ball ruht |
| Wechsel | Auswechslung an der Linie | bis 1,5 s, nur solange der Ball ruht |
| Schuss knapp vorbei | der enttäuschte Schütze | bis 1,4 s, nur solange der Ball ruht |
| Chance | weiter der Ball, Ausschnitt 18 % kleiner | solange der Ball in Tornähe ist, mindestens 2,5 s |

Alle Werte sind Spielwerte. Weite Wege (über 18 m) werden geschnitten, kurze geschwenkt. Zurück zum Ball geht es per Schnitt, wenn er nicht im Bild
ist. Elfmeter und Videobeweis bleiben wie bisher (`render/mood.js`). Während der Zeitlupe führt die Regie nicht.

Jede Einstellung nennt nur, was im Bild sein muss. Den Zoom rechnet `CameraRig.frame` für jeden Bildschirm aus und nutzt nur die Fläche zwischen
Anzeigetafel und Knöpfen.

## 3. Gemessen

Ganze Spiele ohne Bild, dieselben Spiele heute und mit Regie (Großfeld 6, Rasenplatz 6, Park 8).

| Ball nicht im Bild (Anteil der Spielzeit) | heute | mit Regie |
|---|---|---|
| Großfeld quer | 0,42 % | 0,55 % |
| Großfeld hoch | 0,00 % | 0,01 % |
| Rasenplatz quer | 0,06 % | 0,08 % |
| Rasenplatz hoch | 0,00 % | 0,00 % |
| Park quer | 0,00 % | 0,01 % |
| Park hoch | 0,00 % | 0,01 % |

Ohne den Zoom bei Chancen wären es auf dem Großfeld 0,43 %. Eine erste Fassung hielt bei Chancen Ball und Tor zugleich im Bild und verlor den Ball doppelt
so oft wie heute (0,96 %); sie wurde verworfen.

## 4. Offen

- Ton nach Ort und Entfernung, Hall im Stadion, Zurufe der Spieler (Audit P3-14, Rest).
- Auf einem echten Android-Gerät noch nicht angesehen.
