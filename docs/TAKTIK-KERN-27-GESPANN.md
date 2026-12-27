# Taktik-Kern 27: Gespann – Assistenten und vierter Offizieller (Audit P2-12b/c, 2026-12-27)

Nutzerwunsch 2026-12-27: „In höheren Ligen helfen Seitenlinienschiri und 4. Offizieller, ab 2. Liga dann auch der VAR aus.“ Schalter
`OFFICIALS` und `FOURTH` (`src/sim/officials.js`), aus = bitgleich wie vorher. Darstellung `src/render/assistants.js`, Test
`tests/gespann.test.js`.

## 1. Wer ist dabei?

| | ab | Quelle |
|---|---|---|
| Linienrichter aus dem Verein | Kreisklasse | wie bisher |
| zwei Assistenten vom Verband | Kreisliga A (Stufe 4) | NFV Kreis Nienburg, in `src/career/referees.js` |
| vierter Offizieller | 3. Liga (Stufe 10) | [DFB, 16.05.2023](https://www.dfb.de/news/detail/3-liga-fuehrt-vierten-offiziellen-zur-neuen-saison-ein-251461/): in allen Spielen seit 2023/24 |

## 2. Assistenten

Zwei Figuren mit Fahne, je einer pro Hälfte auf gegenüberliegenden Seiten, auf Höhe des vorletzten Verteidigers oder des Balls: langsam im
Seitschritt mit Blick aufs Feld, sonst im Sprint. Bei Abseits bleiben sie stehen und heben die Fahne. Aufwärmer auf dieser Seite stehen 0,5 m
weiter hinten, noch vor der Bank, und laufen sich erst ab Minute 25 warm (Nutzerentscheid 2026-12-27, Spielwert).

**Befund:** Bisher übersah der Schiri jedes Abseits mit 15 % Chance, ob eine Fußspitze oder vier Meter („ohne Linienrichter“, obwohl es
Abseits nur in Ligen mit Assistenten gibt). Echt lagen Assistenten in der Premier League in
[17,5 % von 4960 Situationen](https://pubmed.ncbi.nlm.nih.gov/19308874/) falsch, 773 der 868 Fehler waren nicht gehobene Fahnen; an der Grenze
wird [geraten](https://pmc.ncbi.nlm.nih.gov/articles/PMC4529197/).

**Lösung:** Die Chance, ein Abseits zu übersehen, fällt mit dem Abstand: 50 % an der Grenze, 21 % bei 1 m, 6 % bei 2 m, 0,5 % bei 4 m; im Mittel
wie bisher rund 15 %.

| 144 Spiele, Großfeld | vorher | nachher |
|---|---|---|
| Abseits je Spiel | 1,01 | 1,03 |
| übersehen | 19 % | 19 % |
| klar (über 1,5 m) übersehen | 16 von 78 | 5 von 80 |
| knapp übersehen | 12 von 67 | 22 von 68 |

Pfiffe, Karten und Elfmeter gleich (96 Spiele: 3,38 / 0,97 / 0,24 → 3,34 / 0,96 / 0,23).

**Gemessen und verworfen:** Fouls melden, die der Schiri nicht sieht – kam nur dreimal in 144 Spielen vor.

## 3. Vierter Offizieller (nur Darstellung)

Er steht an der Mittellinie vor der Gegengerade, zeigt jeden Wechsel mit Rückennummern (rot raus, grün rein) und zu Beginn der letzten
Spielminute jeder Hälfte die Nachspielzeit. Die Uhr läuft dann „45+1, 45+2 …“. Spieldauer und Ablauf bleiben. Die Minuten kommen aus den
echten Mittelwerten (`src/sim/stoppage.js`: 2,9 und 5,1), je Tor oder Wechsel mehr oder weniger als üblich eine halbe dazu oder weg
(Spielwert). Üblich sind im Spiel 3,0 und 4,0 (96 Spiele).

## 4. Offen

- Die KI wechselt je Spiel etwa zweimal schon in Minute 31–45; danach die üblichen Werte nachmessen.
- VAR ab der 2. Liga: `TAKTIK-KERN-28-VAR.md`.
