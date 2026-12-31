# Ton nach Ort und Zurufe der Spieler (Audit P3-14, zweiter Teil)

Zwei Schalter, beide eingeschaltet mit Nutzer-OK (2026-12-27): `PLACE` in `src/audio/place.js` (Ton nach Ort) und `CALLS` in `src/render/calls.js`
(Zurufe). Nur Ton und Bild: Beide lesen den Spielstand und ändern ihn nicht, gleicher Startwert ergibt das gleiche Spiel. Alle Töne entstehen
weiter im Gerät selbst, es gibt keine Tondateien.

## 1. Ausgangslage

Jeder Ton lag nur links oder rechts, je nach Lage des Balls. Ein Schuss am anderen Ende des Platzes war so laut und klar wie einer in der Bildmitte.
Die Pfeife kam immer aus der Mitte. Die Zuschauer rauschten links und rechts völlig gleich, also wie aus einem Punkt. Hall gab es nur in der Halle und im
Hinterhof, im Stadion nicht. Spieler riefen nie etwas, nur der Trainer an der Linie.

## 2. Ton nach Ort (`PLACE`)

Das Ohr sitzt in der Bildmitte.

| Teil | Wirkung |
|---|---|
| Links und rechts | nach der Lage im Bild, nicht mehr nach festen Metern |
| Entfernung | außerhalb des Bilds leiser und dumpfer |
| Kamera nah dran | bis zu 25 % lauter |
| Pfeife | klingt, wo der Schiedsrichter steht |
| Zuschauer | links und rechts verschiedenes Rauschen, die Menge ist rundherum |
| Hall | Stadion und ausgebaute Plätze: wenig, 0,09 s später (die Ränge sind weit weg); Großfeld mit Tribüne: sehr wenig; Halle und Hinterhof wie bisher |

Alle Zahlen sind Spielwerte.

## 3. Zurufe (`CALLS`)

| Lage | Wer ruft | Beispiele |
|---|---|---|
| Gegner näher als 2,8 m, wenn der Ball ankommt | der nächste Mitspieler | „Hintermann!“, „Mann kommt!“ |
| kein Gegner im Umkreis von 9 m, wenn der Ball ankommt | der nächste Mitspieler | „Zeit!“, „Dreh auf!“ |
| Ballführender unter Druck | der nächste freie Mitspieler | „Hier!“, „Spiel ab!“ |
| Ecke gegen die eigene Mannschaft | der Torwart | „Jeder einen!“, „Ran an den Mann!“ |
| Torwart hat den Ball gefangen | der Torwart | „Raus da!“, „Aufrücken!“ |
| Anstoß nach einem Gegentor | der Torwart | „Weiter geht’s!“, „Kopf hoch!“ |

Zwischen zwei Zurufen liegen mindestens 9 s, bis zum gleichen Anlass 24 s. Über dem Kopf steht kurz eine kleine Blase, auf Deutsch oder Englisch. Der
Zuruf sagt nur, was ohnehin passiert. Er gibt keinem Spieler einen Vorteil.

**Seit 2026-12-31 überholt (ROADMAP 82 b):** Die Zurufe sind jetzt Aufnahmen KI-erzeugter Stimmen (`src/audio/voices.js`). Bis dahin galt:

Die Stimme ist gerechnet: ein Grundton und drei Klangfarben, die den Selbstlauten des gerufenen Worts folgen. Man hört die Silben und die Melodie, aber
keine deutlichen Wörter.

| Wert | Art |
|---|---|
| Grundton 259 Hz | gemessen: rufende Männer, normal sprechen sie mit 102 Hz ([Raitio u. a. 2013, Tabelle 1](https://www.pure.ed.ac.uk/ws/files/14560064/Raitio_Suni_et_al_2013_Analysis_and_Synthesis_of_Shouted_Speech.pdf)) |
| Klangfarben a, e, i, o, u | gemessen: [Peterson und Barney 1952](https://www.cs.princeton.edu/courses/archive/spr99/cs325/formants.html), Männer |
| ö, ü | Näherung aus derselben Tabelle |
| Stimmlage je Spieler ± 35 Hz, Dauer, Lautstärke, Abstände, Meter | Spielwerte |

## 4. Gemessen

Zurufe in ganzen Spielen ohne Bild (gleiche Startwerte 9100 bis 9104, auf den beiden großen Plätzen bis 9103):

| Platz | Zurufe je Spiel | im Schnitt alle |
|---|---|---|
| Halle | 14,6 | 14 s |
| Park | 17,6 | 14 s |
| Sportplatz | 33,5 | 16 s |
| Großfeld | 37,0 | 14 s |

Ton der echten Spielschleife, dieselbe Szene von 16 s heute und neu:

| | heute | neu |
|---|---|---|
| Stadion: Ähnlichkeit links/rechts (1 = gleich) | 0,93 | 0,37 |
| Stadion: Lautstärke im Schnitt | −35,5 dB | −35,3 dB |
| Park: Lautstärke im Schnitt | −40,0 dB | −38,7 dB |
| übersteuerte Stellen | 0 | 0 |

Lauteste Zehntelsekunde einzeln: Zuruf −27 bis −30 dB, 26 m außerhalb des Bilds −35 dB; zum Vergleich Pfiff −25, Schuss −26, Kopfball −33,
Ballkontakt −42 dB. Ein Zuruf ist also deutlich zu hören, bleibt aber leiser als Pfiff und Schuss.

## 5. Dazu bei der Kameraregie

Wer in den Einstellungen „Bewegung: Reduziert“ gewählt hat, bekommt die Kameraregie nicht mehr von selbst. Wer sie trotzdem möchte, schaltet sie unter
„Spiel“ ein. Diese Wahl gilt dann immer.

## 6. Offen

- Wie es klingt, kann nur ein Mensch beurteilen. Hier sind nur Lautstärke, Stereobreite und Klangbild gemessen.
- Gerätetest auf einem echten Android-Handy, dort meist mit einem einzigen Lautsprecher.
- Eigene Geräusche für Laufen, Grätschen je Belag und Gesänge je Verein sind nicht Teil dieser Runde.
