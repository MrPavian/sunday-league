# Plan: Spielerwelt erneuert sich (Master-Test K3) und Gerüchte-Stärke (K1)

Auftrag (2026-12-27): nach dem Master-Test. Beginn erst, wenn der Bericht fertig ist.

## Befund
- `playerOf`: Alter = Grundalter + (Saison − 1) für alle 25.000 Pool-Spieler; niemand außerhalb des eigenen Kaders hört auf.
- Das Grundalter ist je Klasse gleichmäßig gewürfelt (data/tiers.js: ok 17–44, gut 18–40, stark 19–38, dorfstar 21–38, superstar 25–39, legende 32–42).

## Idee (einfachste Lösung)
Jede Pool-Nummer durchläuft ihre Altersspanne im Kreis: Wer das Höchstalter seiner Klasse überschreitet, hört auf; unter derselben Nummer
beginnt ein neuer Spieler im Mindestalter der Klasse (neuer Name, neues Aussehen, neuer Beruf; gleiche Position, Klasse, Werte, Niveau).
- Weil die Alter gleichmäßig verteilt sind, bleibt die Altersverteilung jedes Jahr genau wie in Saison 1.
- Werte und Stärke je Nummer bleiben gleich → Stärke der KI-Vereine und Torverteilung bleiben unverändert (die gewünschte Grundlage).
- Kein neuer Wert erfunden: Die Spannen stehen schon im Spiel.

## Wer NICHT ausgetauscht wird (behält Person, altert weiter)
Eigener Kader, A-Jugend, Ehemalige (`alumni`, `formers`), Alte Herren (`oldBoys.squad`), Ehrenämter (`staff.*`, `youth.coach.from`),
Trainer (`coach.idx`), Kapitän, `flags` mit Spielern (chatFeud, pastLink, dauerabsager, stars, poached). Festgehalten in einer Liste im Spielstand
(Nummer → Generation), neu bestimmt an genau einer Stelle: beim Saisonwechsel, bevor die Saison hochzählt.
Zu klären: Gegner der Ü32-Runde (`oldBoys.league.opps`): Wer neu beginnt, ist zu jung → dort Ersatz ab 32 nachrücken lassen.
Entwicklung (`players[idx].delta`) eines Ausgeschiedenen löschen.

## Alte Spielstände
Laden ändert nichts (ohne Liste gilt die alte Rechnung). Der Austausch beginnt beim nächsten Saisonwechsel; dann Meldung im Kreisblatt
(„Generationswechsel in der Liga“). Prüfen mit den 58 alten Ständen und L1–L12.

## Prüfungen
- alter.mjs / jugend.mjs: Alter je Saison 1–30 gleich wie Saison 1; freie Talente bis 18 nie 0.
- Eigene Spieler, Ehemalige, Ehrenämter: Name und Alter über 20 Saisons fortlaufend.
- Kaderstärke der KI-Vereine vorher/nachher gleich; kein Spieler zweimal im selben Verein; Namen eindeutig je Kader.
- Speichern/Laden bitgleich, Rechenzeit des Saisonwechsels, volle Suite.

## Danach zu entscheiden (Nutzer)
- Profiligen altersgerecht? Heute 17–44 wie in der Freizeitliga, echte Bundesliga deutlich jünger (Quelle suchen). Eigener Schritt.

## Gerüchte (K1)
`makeRumors` und `addRumor`: `playerOf(career, p.poolIndex).rating` statt `p.rating`. Zufallsfolge unverändert. Alte Gerüchte laufen nach 2–4 Wochen aus.
Test: Spanne enthält in jeder Liga die echte Stärke. Dazu K2 (Rohdiamant-Grenze relativ zur Liga) als Vorschlag, nicht ohne OK.

## Ansatzpunkt im Code (gelesen, noch nichts geändert)
- Alles läuft über `rawPlayer(career, idx)` (career.js:165); `playerOf` baut darauf auf. Dort wird die Generation eingesetzt: gleiche Klasse,
  Position, Werte, Eigenschaften; neuer Name, neues Aussehen, neuer Beruf, neues Grundalter (so, dass Grundalter + Saison − 1 wieder im Fenster liegt).
- Unkritisch (brauchen nur Klasse/Position/Niveau): career.js 270–281, 833, 901–931; pyramid.js; transfers.js 520; nationalteams.js 120.
- Umstellen auf `rawPlayer(career, …)`, weil Name oder Alter gelesen werden: career.js 523, 986, 1001, 1023, 1056, 1286; training.js 74–98 (junger Gast nach
  Grundalter!); personal.js 185; stories.js 262; oldboys.js 150 (Alter Ü32); nationalteams.js 138; natcoach.js 95.
- Liste der festgehaltenen Personen beim Saisonwechsel bestimmen, vor `career.season++` in `nextSeason`.

## Stand 2026-12-28, 00:46 UTC: gebaut in einer Arbeitskopie (regie/k3), Änderung liegt in k1k3.patch
- Neue Datei src/career/renewal.js, Nachfolger in generator.js (heir), Ansatz in career.js rawPlayer/nextSeason, 7 neue Tests (renewal.test.js), jeder schlägt ohne seine Reparatur an.
- Dabei gefunden und behoben: N2 Saisonwechsel bricht ab, wenn ein Spieler des Relegationsgegners vom Vorjahr in der eigenen A-Jugend steht (career.js, relegationOf statt career.relegation); Nachfolger erbte Freund-/Feindschaften; älteste Namensliste ohne Herkunft.
- Prüfung: 25 Saisons Startwert 11 und 21, 58 alte Stände je ein Saisonwechsel (0 Fehler, 0 falsche Personen), 177 Karriere-Testdateien grün.
- Einspielen: cd /home/user/sunday-league && git apply --3way <patch>; dann punkt-65, volle Suite auf GitHub, dann main zusammen mit 4654cb0, ROADMAP 79 und dem Bericht.
