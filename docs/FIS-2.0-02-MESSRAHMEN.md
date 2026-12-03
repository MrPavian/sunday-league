# FIS 2.0 – Schritt 2: Messrahmen und Ausgangsstand

Stand 2026-12-03. Nutzerauftrag „fang mit Schritt 2 an“. Konzept: `docs/FIS-2.0-01-ARCHITEKTUR.md` Abschnitt 8.
**Kein Spielcode geändert.** Neu: `scripts/qa-fis.mjs` (Messrahmen), `tests/fixtures/qa-fis-baseline.json` (Basis, heutiger Stand).

## 1. Aufbau

`node scripts/qa-fis.mjs` misst je Format (5er Ascheplatz Niveau 1, 7er Rasenplatz 1, 9er Sportplatz 3, Großfeld 5) die Tests A–I
des Masterprompts mit festen Seeds (20000 ff.) und festen Kadern, ohne KI-Trainer. 550 Spiele je Format, rund 23 min auf 4 Kernen.
Vergleich mit der Basis wie `qa-regress.mjs`: Hinweis ab 2, Warnung ab 3 Standardfehlern. Basis nur mit Freigabe neu schreiben.

| Test | Aufbau | Hauptgrößen |
|---|---|---|
| A Klasse | zentraler Mittelfeldspieler von Mannschaft 0: Technik, Passen, Spielintelligenz −0,3 / 0 / +0,3; beide Bänke leer, damit er durchspielt | seine Pässe, Passquote, unter Druck, überspielte Linien/Gegner, Steilpässe, xA |
| B Taktik | gleiche Kader; Mannschaft 0 Stil X gegen „ausgewogen“ | Ballbesitz, Pässe je Ballbesitz, Field Tilt, hohe Ballgewinne, PPDA-artig, Flanken, lange Bälle, Tiefe/Breite gegen den Ball |
| C Disziplin | Befehl „kompakt“ gegen ohne Befehl | Tiefe, Breite, Abstand zum Aufgabenpunkt (`m.tactics`) |
| D Pressing | Hohes Pressing gegen Kurzpass / gegen direktes Spiel; Kontrolle ausgewogen gegen Kurzpass | hohe Ballgewinne, PPDA-artig, Gegendruck nach Ballverlust, Passquote des Gegners |
| E Stärke | Niveau n gegen n + 3 | Passquote, unter Druck, Zweikämpfe, zweite Bälle, Schüsse, xG, Tore |
| F Umschalten | Kontrollspiele aus B | Zeit bis 3 Spieler am Ball (Radius 0,15 · halbe Länge), Anteil mit Gegendruck, Rückgewinn < 5 s, Abschluss < 10 s nach Gewinn |
| H Determinismus | 2 Seeds je Format zweimal und ohne Analytics | gleiche Ereignisfolge (Prüfsumme) |
| I Rechenzeit | alle Spiele | ms je Spiel, µs je Schritt (4 Prozesse parallel – höher als Einzelmessung) |

Herkunft: MEASURED (Ereignis), DERIVED (Protokoll/Positionen mit genannter Schwelle), MODELED (xG, Druckmodell). PPDA ist eine
Näherung aus dem Protokoll, nicht die Opta-Definition. C misst bis FIS-Schritt 6.4 nur, ob ein Formbefehl umgesetzt wird (es gibt
noch keinen Disziplinwert je Spieler).

## 2. Ausgangsstand (Basis, Auszug Großfeld; alle Formate in der Basisdatei)

| Test | Befund (Mittel ± Standardfehler) | Bedeutung für FIS |
|---|---|---|
| A | Besserer Spielmacher (+0,3 gegen −0,3): +3,8 ± 0,6 Pässe, Passquote +7 ± 3 Punkte, +1,7 ± 0,4 überspielte Linien; Steilpässe +0,6 ± 0,2. Auf 5er/7er/9er ähnlich (+4–5,6 Pässe, +7–11 Punkte) | Klasse wirkt – vor allem, weil er öfter angespielt wird und genauer spielt; **Spielintelligenz wirkt heute nicht** (`MIND` aus) |
| B | Pässe je Ballbesitz 1,26–1,46 bei **allen** Stilen; Kurzpass gegen ausgewogen +0,05 ± 0,05, Ballbesitz ±0. Unterschiede zeigen sich bei langen Bällen (Konter/Mauern +11–12), Tiefe (Pressing −6,4 m, Mauern +5,9 m), Flanken (Flügel +4,6), Breite (Flügel +3,0 m) | **Ballbesitzfußball ist kaum erkennbar** – Ballbesitze sind zu kurz. Stile unterscheiden sich in Form und Passart, nicht im Spielaufbau |
| C | „Kompakt“: Tiefe −3,4 ± 0,4 m, Breite −3,6 ± 0,2 m gegen den Ball, Abstand zum Aufgabenpunkt −1,3 m | Formbefehle werden umgesetzt |
| D | Pressing gegen Kurzpass: Gegendruck nach Ballverlust 53 → 68 %, PPDA 4,8 → 3,7, hohe Ballgewinne 3,4 → 4,8; Passquote des Gegners unverändert (59,5 / 60,7 %), Tore und xG gleich | Pressing ist messbar aktiver, **schadet dem Gegner aber nicht** – kein Druck auf den Passweg, keine Fehler unter Druck |
| E | Niveau +3: Passquote +10 Punkte, unter Druck +16, Zweikämpfe 63 : 37 %, Tore 3,9 : 0,55 | Stärke wirkt deutlich |
| F | Zeit bis 3 Spieler am Ball 4,1 s; Gegendruck in 47 % der Ballverluste; Rückgewinn < 5 s 33 %; Abschluss < 10 s nach Gewinn 20 % | Ausgangswerte für Gegenpressing und Konter |
| H | gleiche Folge bei gleichem Seed, auch ohne Analytics – alle Formate | Determinismus hält |
| I | Großfeld 3,7 s je Spiel, 95 µs je Schritt (4 parallel); 9er 2,8 s, 7er 1,9 s, 5er 1,4 s | Budget E2: je Schicht ≤ +20 %, gesamt ≤ +50 % gegenüber diesen Werten |

Auffällig über alle Formate: Auf dem 5er bleibt der Zweikampfanteil bei Niveau +3 gleich (51 : 49 %), auf 7er bis Großfeld
steigt er deutlich (58–64 %).

## 3. Folgen für die nächsten Schritte

- Schritt 3 (Aufteilen von `ai.js`, bitgleich): `qa-fis` muss ohne jede Abweichung laufen (Basis unverändert, H ja).
- Die Ziele für FIS lassen sich jetzt messen: Pässe je Ballbesitz und Ballbesitz-Unterschied (B), Wirkung von Spielintelligenz (A),
  Wirkung des Pressings auf den Gegner (D), Umschaltwerte (F) – je gegen diese Basis.
