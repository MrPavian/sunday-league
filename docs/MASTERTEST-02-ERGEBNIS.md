# Master-Test, Teil 2: Ergebnis und Mängelliste (ROADMAP 71, Audit Punkt 15)

Geprüft: Version 174 (`5dffd99`). Vergleich: Version 173 (`06c54f0`). Der Test selbst hat nichts am Spiel geändert; K1, K3 und N2 sind danach
im Nutzerauftrag behoben worden (siehe Ende). Zahlen in Klammern „±“ sind ein Standardfehler; „gesichert“ heißt mehr als drei Standardfehler.

## Kurz

- Kein verlorener Spielstand, keine kaputte Zahl in der Karriere. Alle automatischen Prüfungen grün (29 von 29).
- Ein seltener Abbruch beim Saisonwechsel (N2), erst beim Beheben von K3 gefunden.
- Ein schwerer Mangel (Karriere): Die Spielerwelt altert, ohne dass Nachwuchs kommt.
- Ein mittlerer bis schwerer Mangel (Karriere): Die Gerüchteküche zeigt ab der Kreisliga A eine viel zu niedrige Stärke.
- Zwei Trainerbefehle schaden auf den kleineren Plätzen, statt zu helfen.
- Vier mittlere, gut sichtbare Anzeigefehler, der Rest ist gering.
- Die Verteilung der Ergebnisse (knapp, torreich, Außenseiter) ist auf allen Plätzen breit und bleibt die Vorgabe.

## Was geprüft wurde

| Teil | Umfang | Ergebnis |
|---|---|---|
| 1 Automatische Prüfungen | 369 Testdateien, 4 Browser-Prüfungen, Wiederholbarkeit, 9 Karrieren über je 10 Saisons | grün, 0 Abbrüche |
| 2 Kennzahlen gegen 173 | 8 Plätze und Stadion, 6.000 Spiele, dazu 2.760 Spiele Gegenprobe | siehe unten |
| 3 Kreuz und quer | 8.064 Spiele Spielweisen, 2.304 Spiele Systeme, 5 Plätze Trainerbefehle (6.800 Spiele, Gegenprobe 2.400), 3 Plätze × 8 Wetter, 4 Plätze Unterzahl (3.072 Spiele) | siehe unten |
| 4 Schalter einzeln aus | 21 Schalter, je 48 Spiele, Großfeld | 6 deutlich wirksam, kein Schalter verschiebt die Tore gesichert |
| 5 Karriere | 58 alte Stände aus 10 Versionen, Speichern nach jedem Schritt (6 Saisons), Stufe 1–12 über 14 Saisons | alle geladen, bitgleich, 0 Fehler |
| 6 Durchspielen | 596 Bildschirme (Deutsch, Englisch, vier Größen), 38 3D-Bilder | 0 Seitenfehler, Anzeigefehler S1–S17 |
| 7 Rechenzeit und Speicher | Grafikaufwand an 10 Orten, 13 Karrierespiele am Stück | Grafik in den Grenzen; Speicher +6,1 MB (173: +7,0); Rechenzeit Großfeld +44 %, im Spiel nicht spürbar (R1) |
| 8 Tests, die Ereignisse nie leeren | 19 Dateien | 18 unauffällig, 1 Test hängt am Startwert |

## Ergebnisse je Platz (Spielweisen kreuz und quer, je 1.008 Spiele)

| Platz | Tore je Spiel | 0:0 | Unentschieden | ein Tor Abstand | 7 und mehr Tore | Sieg des schwächeren Kaders |
|---|---|---|---|---|---|---|
| Parkplatz | 2,69 ± 0,10 | 7 % | 26 % | 40 % | 3 % | 16 % |
| Hinterhof | 4,00 ± 0,13 | 2 % | 19 % | 32 % | 11 % | 20 % |
| Park | 2,48 ± 0,09 | 10 % | 25 % | 35 % | 1 % | 19 % |
| Halle | 2,90 ± 0,07 | 6 % | 23 % | 37 % | 4 % | 19 % |
| Ascheplatz | 3,75 ± 0,11 | 3 % | 23 % | 34 % | 9 % | 16 % |
| Rasenplatz | 3,90 ± 0,14 | 2 % | 19 % | 37 % | 10 % | 20 % |
| Sportplatz | 4,05 ± 0,10 | 2 % | 20 % | 34 % | 12 % | 22 % |
| Großfeld | 2,72 ± 0,07 | 5 % | 24 % | 41 % | 2 % | 16 % |

## Gegen Version 173

- Großfeld (360 Spiele): Tore 2,81 → 2,35, Schüsse 17,3 → 12,9, Paraden 6,8 → 3,3, Pässe 172 → 207, Schüsse aufs Tor 60 → 45 %, Freistöße
  9,6 → 4,7, Abseits 4,87 → 0,68. Das sind die gewollten Folgen des Audits. Gemessen ist hier ohne KI-Trainer und nur mit den Grundtaktiken; mit
  gemischten Spielweisen und KI-Trainer sind es 2,72 Tore und 1,46 Abseits.
- Kleine Plätze: Tore 3,85 → 3,66 (−0,20 ± 0,09 je Spiel, 840 Spiele je Fassung, zweimal mit verschiedenen Startwerten gefunden), Fouls rund 20 %
  weniger, Pässe +1 bis 3 %. Ursache ist der Körperkontakt: Schaltet man nur ihn ab, sind es wieder 3,84 Tore. Die Breite bleibt: Unentschieden
  21 → 22 %, ein Tor Abstand 34 → 35 %, sieben und mehr Tore 12 → 8 %. Kein Mangel.
- Elfmeter: 0,35 ± 0,04 je Spiel (240 neue Spiele). Echt sind 0,27
  ([bundesliga.com](https://www.bundesliga.com/de/bundesliga/news/trends-saison-2024-25-tore-joker-zuschauer-elfmeter-killer-32319)). Das ist
  leicht darüber, aber nicht gesichert. Kein Mangel, wird weiter beobachtet.

## Spielweisen, Systeme, Befehle, Wetter, Unterzahl

- Spielweisen: keine nutzlos, keine unschlagbar. Alle liegen zwischen −0,37 und +0,47 Toren je Spiel. Gesichert stark: Offensiv auf Park, Asche und
  Großfeld, Kurzpass auf Rasen- und Sportplatz, Pressing auf dem Großfeld. Gesichert schwach: Konter auf dem Großfeld, Mauern auf dem Rasenplatz.
  Flügelspiel liegt auf 7 von 8 Plätzen etwas im Minus (−0,13 bis −0,32).
- Systeme: auf dem Großfeld alle innerhalb ±0,14 Toren. Drei auffällige Systeme (2-2-2 auf Rasen, 4-3-1 auf dem Sportplatz, 2-2 in der Halle) haben
  sich mit neuen Startwerten nicht bestätigt. Bestätigt ist nur der Hinterhof: 1-2 liegt 0,42 ± 0,13 Tore über dem Schnitt, 2-1 um
  0,42 ± 0,15 darunter. Das ist so groß wie die Unterschiede der Spielweisen und kein Mangel.
- Trainerbefehle: 33 Befehle auf fünf Plätzen, je 40 Spiele. Fast alle wirken in die angekündigte Richtung, auf den großen Plätzen deutlicher als auf
  Hinterhof und in der Halle. Zwei Befehle schaden aber, statt zu helfen (Mangel B2, Gegenprobe mit
  160 neuen Spielen je Platz): „Nach außen lenken“ kostet im Schnitt 0,47 ± 0,09 Tore je Spiel, „Zentrum zumachen“ in der Halle 0,54 ± 0,17 und auf dem
  Sportplatz 0,84 ± 0,21. Auf dem Großfeld ist „Nach außen lenken“ wirkungslos, „Zentrum zumachen“ hilft dort (Gegnerschüsse −0,9 je Spiel).
- Wetter: Hitze kostet am meisten Kraft (am Ende rund 10 Punkte weniger), tiefer Boden 3 bis 5 Punkte. Nebel ist reine Optik. Schnee kostet
  keine zusätzliche Kraft (Mangel W1). Auf dem Großfeld fallen im
  Schnee außerdem 2,95 statt 2,11 Tore (180 Spiele je Lage, 5 Standardfehler). Frost ist unauffällig.
- Unterzahl: Ein Spieler weniger ab Anpfiff kostet 0,6 Tore (Großfeld) bis 1,4 Tore (Halle), zwei weniger 1,4 bis 2,8. Je kleiner das Feld,
  desto schlimmer. Überraschungssiege bleiben möglich: mit einem Mann weniger 14 bis 26 % Siege, mit zweien 4 bis 17 %. Kein Mangel.

## Mängelliste

### Schwer

| Nr. | Mangel | Beleg | Vorschlag |
|---|---|---|---|
| K3 | Spielerwelt altert ohne Nachwuchs. Niemand außerhalb des eigenen Kaders hört auf, keine jungen Spieler kommen nach. | Freie Talente bis 18: Saison 1: 366, Saison 2: 150, ab Saison 3: 0. KI-Kader im Mittel 32 Jahre (Saison 1) → 43 (Saison 14), ältester Erstligaspieler 57. A-Jugend später leer. | Karriereende und junge Nachfolger für alle Spieler außerhalb des eigenen Vereins. **Behoben.** |

### Mittel

| Nr. | Mangel | Beleg | Vorschlag |
|---|---|---|---|
| K1 | Gerüchteküche zeigt die Grundstärke statt der echten Stärke | echte Stärke in der angezeigten Spanne: 73 % (Freizeitliga), 65 % (Stufe 2), 25 % (Stufe 3), ab Stufe 4 höchstens 1 %; ab Stufe 8 rund 65 Punkte zu niedrig | echte Stärke anzeigen. **Behoben.** |
| B2 | Trainerbefehle „Nach außen lenken“ und „Zentrum zumachen“ schaden auf den kleineren Plätzen | zusammen −0,47 ± 0,09 und −0,34 ± 0,09 Tore je Spiel (je 800 Spiele) | Ursache suchen; auf Plätzen ohne Nutzen notfalls nicht anbieten. **Behoben.** |
| W1 | Schnee macht das Spiel leichter statt schwerer: keine zusätzliche Kraft, auf dem Großfeld 40 % mehr Tore **Behoben.** | Tore 2,11 → 2,95, Schüsse 12,5 → 14,8, Kraft am Ende +1 bis +3 Punkte | Schnee wie tiefen Boden behandeln (Laufen kostet mehr), dann neu messen; zusammen mit W2 |
| S1 | Spielernamen auf den Kaderkarten unten abgeschnitten **Behoben.** | alle Größen | Kartenhöhe anpassen |
| S11 | Liveticker zeigt „Ausrichtung: undefined“ **Behoben.** | bis zur ersten Änderung der Ausrichtung, Deutsch und Englisch | Anzeige trennen vom Schalter |
| S12 | Zeitung im Hochformat: Noten laufen über die Blätterleiste und aus dem Blatt **Behoben.** | 360 und 320 px | Seite wachsen lassen |
| S17 | Gründungsseite quer und Desktop: Hinweis liegt über der Auswahl „Landesverband“ **Behoben.** | 800 × 360, 1366 × 768 | einspaltig setzen |

### Gering

| Nr. | Mangel |
|---|---|
| K2 | „Rohdiamant“ ist eine feste Grenze aus der Freizeitliga; ab Stufe 5 ist jeder junge Gast einer **Behoben.** |
| N2 | Saisonwechsel bricht ab, wenn ein Spieler des Relegationsgegners vom Vorjahr in der eigenen A-Jugend steht (schon in 173, selten). **Behoben.** |
| N1 | Meldungen vom letzten Spiel vor der Winterpause kommen erst in der Woche danach (schon in 173) **Behoben.** |
| S2, S3 | doppelter Trennpunkt in der Kaderzeile, Punkt am Zeilenanfang in der Gerüchteküche **Behoben.** |
| S4, S5, S15 | Bedienhilfen: 29 Farbknöpfe ohne Namen, zwei Listen nicht per Tastatur zu bewegen, Kontrast knapp zu schwach (Tabellenkopf 2,94), einige Knöpfe im Spiel unter 44 px **Behoben.** |
| S6 | Wasserspritzer und Schneebrocken so groß wie der Ball **Behoben.** |
| S7 | „2-1-1“ bricht im Hochformat mitten im System um **Behoben.** |
| S8 | „~69 %“ sieht in der Pixelschrift aus wie „-69 %“ **Behoben.** |
| S9 | große Beträge ohne Tausenderpunkte in Pokal- und Sponsorentexten **Behoben.** |
| S10 | Wort „Abwehrlinie“ auf der Taktiktafel von einem Spielerpunkt verdeckt, Kraft-Schildchen verdecken Namen **Behoben.** |
| S13 | Tutorial-Knöpfe „Nein, danke“ und „Tutorial beenden“ kaum lesbar **Behoben.** |
| S14 | Einstellungen erwähnen noch „wer selbst spielt“ **Behoben.** |
| B1 | „Tempo raus: Länger überlegen“ stimmt nicht mehr, die Mannschaft spielt mehr und sicherere Pässe **Behoben.** |
| W2 | Rasenheizung schützt nur vor der Platzsperre; im Spiel ist der Platz auch in der 1. Liga weiß oder gefroren. Echt ist sie ab der 3. Liga Pflicht, Alternative volles Dach ([DFB-Saisonreport 2023/24](https://www.dfb.de/ePaper/DFB-Saisonreport-3-Liga-202324/51/)) **Behoben.** |
| S16 | Englisch: „8. place“, deutsche Anführungszeichen **Behoben.** |
| R1 | Rechenzeit je Spielschritt auf dem Großfeld 0,07 → 0,10 ms. Im laufenden Spiel nicht spürbar, ein übersprungenes Spiel dauert hier rund 3 statt 2 Sekunden |
| T1 | Prüfskript `longrun.mjs` meldet eine Nachricht doppelt (Fehler des Skripts) **Behoben.** |
| T3 | Speicherprüfung `memory.mjs` bleibt bei mehr als vier Spielen im Pokal stehen (Prüfskript) **Behoben.** |
| T4 | `orders-check-expect.mjs` erwartet bei drei Befehlen noch das alte Verhalten (Prüfskript) **Behoben.** |
| T2 | Test `switches.test.js` hängt am Startwert; Vorschlag `aiCoach: false` in diesem einen Test **Behoben.** |

## Fragen an den Nutzer

1. In den Profiligen sagen je Woche 16–22 % des Kaders aus privaten Gründen ab wie in der Freizeitliga („Bin auf Montage in Dortmund“). Sollen Profis
   seltener und aus anderen Gründen fehlen? Dortmund ist außerdem ein echter Ort.
2. T2: Darf der eine Test so geändert werden?

## Berichtigungen früherer Aussagen

- Abseits: Das alte Ziel „4 bis 5 je Spiel“ war ein Lesefehler. Echt sind 3,6 je Spiel (Bundesliga 2024/25, eigene Summe aus
  [statarea.com](https://www.statarea.com/competition/details/Germany+-+Bundesliga+2024%2F2025/statistics)). Auf die kurze Spielzeit gerechnet sind
  1,46 stimmig, also kein Mangel.
- „Mannschaft 0 ist im Vorteil“: widerlegt mit getauschten Seiten (−0,05 bis +0,11 Tore, höchstens 1,1 Standardfehler).
- „Erstligist verliert im Pokal gegen Oberligisten“: kein Mangel, der Testverein war künstlich aufgestiegen und schwächer (118 gegen 131).

## Nicht geprüft

- Echtes Android-Gerät (macht der Nutzer).
- Ton nur über die automatischen Tests, nicht mit dem Ohr.

## Danach behoben (Nutzerauftrag „Ok, danach mit Alterung und Gerüchteküche anfangen“)

- **K3 Spielerwelt** (`src/career/renewal.js`): Jede Nummer im Spielerpool durchläuft die Altersspanne ihrer Klasse im Kreis. Wer das Höchstalter
  überschreitet, hört auf, unter derselben Nummer beginnt ein Nachfolger im Mindestalter: neuer Mensch, gleiche Position, Klasse und Stärke. Wer zum
  eigenen Verein gehört oder gehörte, bleibt derselbe Mensch. Kein neuer Spielwert. Gemessen in Saison 26: Gegner 18/31/44 Jahre (jüngster, mittlerer,
  ältester) statt 42/54/68, freie Talente 53 statt 0. Alte Spielstände: Laden ändert nichts, der Wechsel kommt im nächsten Sommer mit einer Meldung.
- **K1 Gerüchteküche**: Die Spanne liegt jetzt in allen zwölf Ligen um die echte Stärke.
- **N2**: Beim Aufräumen zählt nur noch der Relegationsgegner der laufenden Saison.
- Geprüft: zwei Karrieren über 25 Saisons, 58 alte Spielstände über einen Saisonwechsel, 7 neue Tests (`tests/renewal.test.js`), volle Suite.

## Danach behoben (Nutzerauftrag „Ja, Reihenfolge passt, Profis und Test auch ändern“)

- **W1 Schnee**: Laufen kostet 15 % mehr Kraft (hergeleitet, `weather.js` SNOW_DRAIN), und die Pässe geraten zu kurz, weil die Spieler die
  Extrabremsung nur zu 30 % ausgleichen (Spielwert SNOW_PASS). Tore je Spiel ohne Schnee / vorher / jetzt: Großfeld 2,35 / 2,77 / 2,09,
  Rasenplatz 3,44 / 3,81 / 3,61, Ascheplatz 3,37 / 3,27 / 3,09 (150 bis 240 Spiele je Wert).
- **W2 Rasenheizung**: Mit Heizung bleibt das Spielfeld bei Schnee und Frost grün und normal bespielbar, ringsum liegt Schnee. Eigener Verein: wenn
  gebaut. Gegner: ab der 2. Liga, dort verlangt sie die Zulassung (`license.js`).
- **Profis**: Ab der 3. Liga sagt je Spieler und Woche rund 1 % ab, mit eigenen Gründen und ohne Nachhaken. Kein echter Ortsname mehr. Vorteil
  gegenüber den Gegnern (15 % Ausfälle einschließlich Verletzter): rund 0,05 Tore je Spiel.
- **Pfützen** (Nutzerwunsch 2026-12-28): weg auf Sportplatz, Großfeld und in Stadien. Tore bei Regen auf dem Großfeld 1,69 mit und 1,74 ohne Pfützen
  (je 120 Spiele, kein Unterschied).
- **Rohdiamanten** (K2): 6 bis 21 % der jungen Probegäste je Liga (60 Probetrainings je Liga, erneuerte Spielerwelt).
- **B2 Trainerbefehle**: Ursache war der Absichernde. Beide Befehle zogen ihn auf kleinen Plätzen von der Linie Ball – Tor weg und gaben den Weg
  frei. „Zentrum zumachen“ rückt jetzt unterhalb des 11 gegen 11 sanfter ein (Spielwert 0,8 der Breite statt 0,3 bis 0,5): −0,10 ± 0,09 Tore je
  Spiel statt −0,48 ± 0,14, und der Gegner greift um 4,8 ± 0,6 Punkte öfter über außen an. „Nach außen lenken“ gibt es erst im 11 gegen 11: Keine
  von zwölf gemessenen Fassungen lenkte auf kleinen Plätzen, ohne Tore zu kosten (schwach: +0,8 ± 0,6 Punkte bei −0,02 ± 0,09 Toren; stark: +2,4 ± 0,6
  Punkte bei −0,22 ± 0,09 Toren). Gespeicherte Spielpläne behalten den Befehl für später. Hinterhof, Halle, Rasen- und Sportplatz, je Fassung 384 bis
  768 gepaarte Spiele. Großfeld und Stadien rechnen Spiel für Spiel wie vorher.
- **T3 Speicherprüfung**: Das Skript kommt jetzt durch Verlängerung (bis zu drei Pausen) und Winterpause. Es war außerdem blind für festgehaltene
  Elemente (der Browser nennt sie inzwischen anders) und hielt selbst welche fest. Beides behoben; mit absichtlich eingebautem Leck schlägt es an, im
  Spiel bleiben die losgelösten Elemente über zwölf Spiele gleich (1176). Mit den vorgesehenen vier Spielen besteht es. Über zwölf Spiele meldet es
  +8,4 MB Programmspeicher (Grenze 8, unverändert). Das ist kein Leck: Von Spiel 4 bis 12 kommen 2,6 MB dazu, davon 2,0 MB vom Browser übersetzter
  Programmcode und rund 0,3 MB Spieldaten; der Rest entsteht beim Anlaufen in den ersten drei Spielen.
- **T2**: `switches.test.js` rechnet in diesem einen Test ohne KI-Trainer.
- **Nasser Boden** (`sim/incidents.js` `wetSurface`, Nutzer-OK): Auf nassem Großfeld fielen rund ein Viertel weniger Tore als auf trockenem, schon in
  Version 174; echte Zahlen zeigen kaum einen Effekt. Ursachen waren der um 30 % holprigere Boden und Pässe, die auf nassem Rasen genauso schnell
  ankamen wie auf trockenem. Jetzt bleibt der Boden so eben wie vorher, und die Spieler schlagen ihre Pässe wie auf trockenem Boden, sie kommen also
  schneller an. Tore je Spiel (trocken · nass vorher · nass jetzt): Großfeld 2,35 · 1,80 · 2,33 (240 · 240 · 480 Spiele; jetzt auch gleich viele
  torlose, knappe und torreiche Spiele wie im Trockenen), Rasenplatz 3,38 · 3,17 · 3,55, Sportplatz 3,91 · 3,38 · 3,55, Ascheplatz 3,43 · 3,27 · 3,56
  (je 120 Spiele, ± 0,17), Hinterhof 3,92 · 3,89 · 3,67 (240 · 120 · 360 Spiele, ± 0,12; Unterschied nicht gesichert). Trockene Spiele und tiefer Boden im Winter rechnen wie bisher.
