# Taktik-Kern – 01: Zielbild (Entwurf 2026-12-21, ROADMAP 63)

Auftrag (Nutzer, 2026-12-21): Taktiken und Spielweisen von Grund auf neu designen, im Abgleich mit realen Spielweisen, Spielaufbau,
Aufrücken, Spielsystemen, Aufstellungen und KI-Trainern. Entscheidung: kein Neuschreiben der Engine – Bewegung, Ballphysik, Zweikämpfe,
Torwart und Schussmodell bleiben. Neu wird die Taktik-Ebene darüber, als eigener Kern hinter einem Schalter (`TACTIC_CORE`, aus), der
die heutigen Stilwerte (`sim/tactics.js` STYLES) und Befehle (`sim/plan.js`) ersetzt, sobald die Abnahme unten erfüllt ist.

Anlass: Ursachenanalyse `docs/FIS-2.0-46-URSACHEN.md` – Stile sind Bündel aus ~13 Zahlen, die nicht tun, was ihr Name sagt (z. B. `shoot`
wirkt auf dem Großfeld nicht, Konter gewinnt über hoch stehende Stürmer); 111 Schalter ohne gemeinsamen Plan; Flügelspiel und Kurzpass
erspielen keine Chancen, Konter gewinnt gegen jeden Gegner – auch gegen die Mauer.

## 1. Phasenmodell (nach FIFA Enhanced Football Intelligence)

Quelle: FIFA Training Centre, „Enhanced Football Intelligence“ (WM 2022), Spielphasen mit und ohne Ball
(https://www.fifatrainingcentre.com/media/native/world-cup-2022/Enhanced%20Football%20Intelligence%20EN.pdf). Stats Perform trennt im
Ballbesitz Umschalten, Aufbau und gefestigten Ballbesitz (https://www.statsperform.com/resource/phases-of-play-an-introduction).

| Mit Ball | Gegen den Ball |
|---|---|
| Aufbau (unbedrängt / bedrängt) | Hohes Pressing / hoher Block |
| Vorwärtsspiel (Progression durchs Mittelfeld) | Mittleres Pressing / Mittelfeldblock |
| Letztes Drittel (Chancen erspielen) | Tiefes Pressing / tiefer Block |
| Langer Ball | Gegenpressing (sofort nach Ballverlust) |
| Umschalten nach Ballgewinn / Konter | Rückzug (Erholung der Ordnung) |
| Standards | Umschalten nach Ballverlust |

Jede Spielweise beschreibt ihr Verhalten in **jeder** Phase: Form (z. B. 4-3-3 gegen den Ball → 3-2-5 im Ballbesitz), Höhe der Linien,
Breite, wer aufrückt, wohin gepasst wird, wann geschossen wird, wann gepresst wird. Der Kern erkennt die aktuelle Phase je Mannschaft und
schaltet das Verhalten um – vorhandene Bausteine (Flügel-Teile, Doppelpass, Block, Pressing, Restverteidigung) werden den Phasen zugeordnet.

## 2. Spielweisen (angelehnt an die acht Spielstile von Stats Perform)

Stats Perform beschreibt acht Stile, die gleichzeitig auftreten können: Maintenance (Ball halten), Build Up (Aufbau), Sustained Threat
(anhaltender Druck), Fast Tempo, Direct Play, Counter Attack, Crossing, High Press (https://www.statsperform.com/?p=9019). Im Spiel gibt es
zehn wählbare Spielweisen (sieben bisherige, drei neue nach Nutzerentscheid 2026-12-21); jede bekommt ein Profil aus diesen Bausteinen:

| Spielweise | Kern (Stats-Perform-Bausteine) | Gegen den Ball | Stärke gegen (Ziel) | Schwäche gegen (Ziel) |
|---|---|---|---|---|
| Ausgewogen | Build Up, etwas Direct Play | Mittelfeldblock | – (Bezugsgröße) | – |
| Kurzpass / Ballbesitz | Maintenance, Build Up, Sustained Threat | Mittelfeldblock, Gegenpressing | Mauern (Geduld, Kontrolle); gegen alle weniger Gegentore | Konter (Ballverlust in der Vorwärtsbewegung) |
| Flügelspiel | Crossing, Sustained Threat | Mittelfeldblock | Mauern (enger Block lässt die Flügel frei) | Hohes Pressing (Außenbahn wird zugestellt) |
| Konter | Counter Attack, Direct Play | Tiefer Block | Offensiv, Hohes Pressing (Raum hinter hoher Linie) | Mauern (kein Raum zum Kontern), Kurzpass |
| Hohes Pressing | High Press, Fast Tempo | Hohes Pressing, Gegenpressing | Ausgewogen/Kurzpass mit schwachem Aufbau | Konter, langer Ball über die Linie |
| Offensiv | Sustained Threat, Fast Tempo | Hoher Block | Mauern (Druck, zweite Bälle) | Konter |
| Mauern | – (Ball abgeben, lange Bälle) | Tiefer Block | Konter (kein Raum), Offensiv ohne Breite | Flügelspiel, Kurzpass mit Geduld |
| Gegenpressing (neu) | Fast Tempo, High Press nach Ballverlust | Gegenpressing 5–8 s, dann Mittelfeldblock | Ausgewogen, Kurzpass mit schwachem Aufbau | Langer Ball (Pressing überspielt), Konter bei fehlender Absicherung |
| Langer Ball auf Zielspieler (neu) | Direct Play, zweite Bälle | Mittelfeldblock | Hohes Pressing, Gegenpressing (überspielt) | Mauern mit kopfballstarker Abwehr |
| Positionsspiel (neu) | Maintenance, Build Up, Sustained Threat (fünf Streifen, Halbräume, dritter Mann) | Hoch, Gegenpressing | Mauern, Mittelfeldblock | Konter, Gegenpressing gegen schwachen Aufbau |

Nutzerabnahme 2026-12-21: „Grundlegend stimmen diese Annahmen“; Klasse, Pressing, Gegenpressing, Pressingfallen, Formationen spielen
eine tiefere Rolle (Recherche `TAKTIK-KERN-02`). Die Spalten „Stärke/Schwäche“ sind **Designziele** (Spielwerte), keine gemessene Realität: Fußball kennt kein sicheres Schere-Stein-
Papier. Sie folgen der gängigen Lehrmeinung (Raum hinter hoher Linie, enger Block lässt Breite frei) und werden in der Abnahme geprüft.

## 3. Messgrößen (Definitionen nach Opta / Stats Perform)

| Messgröße | Definition | Bezugswert |
|---|---|---|
| Ballbesitz | Anteil der Ballbesitzzeit | – |
| PPDA | gegnerische Pässe je eigener Defensivaktion in einer Zone; niedriger = mehr Pressing | Premier League 2021/22 niedrigster Wert 8,62 (Liverpool), https://www.premierleague.com/news/4250153 – Zonen je Quelle verschieden |
| Aufbauangriffe | Sequenzen mit 10+ Pässen, die mit Schuss oder Ballkontakt im Strafraum enden (Opta) | https://theanalyst.com/2025/04/analysing-premier-league-playing-styles-2024-25 |
| Direkte Angriffe | Sequenzen ab knapp in der eigenen Hälfte mit mindestens 50 % Raumgewinn zum Tor, Ende mit Schuss oder Strafraumkontakt (Opta) | ebd. |
| Konter (Fast Breaks) | schnelle Angriffe aus der eigenen Hälfte gegen eine nicht geordnete Abwehr (Opta) | ebd. |
| Angriffstempo | Raumgewinn zum Tor in m/s je Sequenz | Premier League 2024/25: Nottingham Forest 2,08 m/s, Bournemouth 2,05 m/s (ebd.) |
| Hohe Ballgewinne | Ballgewinne ab 5 m vor der Mittellinie (Stats Perform High Press) | https://www.statsperform.com/?p=9019 |
| Flanken, Steilpässe, Schüsse nach Entfernung | vorhandene Zähler | Opta: im Strafraum 13–15 %, außerhalb 3–4 % Tore je Schuss |

Jede Spielweise bekommt ein **Profil** in diesen Größen (z. B. Kurzpass: mehr Aufbauangriffe, höherer Ballbesitz; Konter: mehr Konter,
höheres Angriffstempo, weniger Ballbesitz; Hohes Pressing: niedrigere PPDA, mehr hohe Ballgewinne). Das Profil muss im Spiel messbar sein
– sonst ist die Spielweise nicht sichtbar.

## 4. Abnahme

1. **Profil:** Jede Spielweise unterscheidet sich von „Ausgewogen“ gesichert (200 Paare, 95 %) in den zwei bis drei Messgrößen, die sie
   ausmachen (Tabelle in Abschnitt 3), in die richtige Richtung.
2. **Gegenmittel:** In der Matrix Spielweise × Gegner (je 200 Paare, gegen „Ausgewogen“ als Bezug) ist jedes Feld „Stärke gegen“ beim
   Torverhältnis gesichert positiv, jedes Feld „Schwäche gegen“ gesichert negativ oder nicht positiv.
3. **Kein Dauersieger:** Keine Spielweise ist gegen alle Gegner gesichert besser als „Ausgewogen“ (heute: Konter).
4. **Gesamtwerte bleiben:** Tore je Spiel, Schussverteilung nach Entfernung, Ballbesitzphasen wie mit dem neuen Schussmodell
   (`FIS-2.0-46`, Abschnitt 7) – Abweichungen nur mit Nutzerentscheid.
5. **KI-Trainer:** wählt nach dem Scouting das Gegenmittel; der Mensch sieht im Scouting, welche Spielweise der Gegner spielt und was hilft.

Nutzervorgabe 2026-12-22: Ziel ist nicht der Durchschnitt, sondern die **Verteilung und das Unvorhersehbare** – 0:0, 1:0, 1:1 ebenso
wie hohe Siege und torreiche knappe Spiele; der Schwächere gewinnt auch mal; defensiv starke Teams (Catenaccio, aggressiv-defensiv
wie Atlético Madrid) bestehen gegen offensiv starke; Teams mit einem „Lauf“ spielen über ihre Verhältnisse; Glück und Pech gehören dazu.
Spieldauer Großfeld: 2 × 4 min (Nutzerentscheid 2026-12-22, vorher 2 × 5 min).
Bekräftigt 2026-12-26: volle Bandbreite – torarme, knappe und torreiche Spiele –, aber auf realistischem Niveau. Jede Änderung wird deshalb an der
ganzen Verteilung gemessen, nicht nur am Durchschnitt. Stand 2026-12-26 (744 Spiele Großfeld, alle Spielweisen) gegen 1.517 echte Ligaspiele
(Premier League, La Liga, Serie A, Ligue 1, Saison 2015/16, [StatsBomb Open Data](https://github.com/statsbomb/open-data)):

| Tore im Spiel | 0 | 1 | 2 | 3 | 4 | 5 | 6+ | Unentschieden | 1 Tor Abstand | 4+ Tore Abstand | Tore je Spiel |
|---|---|---|---|---|---|---|---|---|---|---|---|
| echt % | 8,0 | 18,3 | 24,7 | 21,0 | 15,0 | 7,3 | 5,7 | 26,5 | 36,8 | 6,3 | 2,63 |
| Spiel % | 6,6 | 21,0 | 23,4 | 20,0 | 14,8 | 7,1 | 7,1 | 22,2 | 39,1 | 5,2 | 2,69 |

6. **Ergebnisverteilung:** Unentschieden-Anteil, häufigste Ergebnisse und Ausreißer in der Größenordnung echter Ligen (Bezug unten),
   gemessen je Spielweisen-Paarung und über eine ganze Saison. Durchschnitt der Tore ist Spielwert (Nutzerentscheid), die Form der
   Verteilung (0:0, knappe Ergebnisse, hohe Siege) soll echt wirken.
7. **Außenseiter:** Der Stärkere (Kaderstärke) gewinnt deutlich öfter, aber nicht sicher – Bezug: Favorit gewinnt ~55 %, Unentschieden
   ~24 % (Premier League); ein Mauern-Team kann gegen ein stärkeres Offensiv-Team mit tiefem Block und Konter bestehen.
8. **Lauf, Glück, Pech:** Serien und Formschwankungen sind möglich (Selbstvertrauen, Moral), Zufall im Abschluss (Pfosten, Abpraller,
   Torwartfehler) bleibt sichtbar – ohne dass ein Team dauerhaft über- oder unterperformt.

Bezugswerte (Sekundärquellen, Größenordnung): Premier League 2005/06–2025/26 Heimsieg 45,6 %, Unentschieden 24,3 %, Auswärtssieg
30,1 %, Favorit gewinnt 54,8 % (https://fixed-match.tips/premier-league-1x2-stats-home-draw-away.php); Unentschieden 24,4 %, bei
gleich starken Teams 27,0 %, bei großem Unterschied 12,9 % (https://thesportsencounter.com/2026/12/09/why-draws-are-footballs-hardest-result-to-forecast/);
häufigste Ergebnisse 1:1 ~11–12 %, 1:0 ~10–11 %, 2:1 ~8 %, 0:0 ~7–9 % (https://www.windrawwin.com/statistics/full-time-scores/,
https://fivethirtyeight.com/features/in-126-years-english-football-has-seen-13475-nil-nil-draws).

## 5. Vorgehen

1. Zielbild (dieses Dokument) – Nutzerabnahme.
2. Ist-Messung: Profil der sieben heutigen Spielweisen in den Messgrößen von Abschnitt 3 und volle Gegenmittel-Matrix (7 × 7) mit dem heutigen Spiel.
   Recherche zu allen Themen: `docs/TAKTIK-KERN-02-RECHERCHE.md`.
3. Phasen-Erkennung im Spiel (welche Phase hat jede Mannschaft gerade) – nur messen, nichts verändern.
4. Kern bauen, Phase für Phase (zuerst gegen den Ball: Blockhöhe und Pressing, dann Aufbau, Vorwärtsspiel, letztes Drittel, Umschalten),
   je mit Abnahme 1–3 für die betroffenen Spielweisen. Großfeld zuerst, dann 9er, 7er, Kleinfeld.
5. KI-Trainer und Befehle auf den Kern setzen, Scouting zeigen.
6. Umschalten (Nutzerentscheid), alte Stilwerte und verwaiste Schalter entfernen.
