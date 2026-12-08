# FIS 2.0 – Verhalten der Spielerrollen und Positionen: Abschluss (Punkt 6, Zusammenspiel)

Stand 2026-12-08. ROADMAP „Verhalten der Spielerrollen und Positionen“ (Nutzerauftrag 2026-12-06) mit allen Nebensträngen.

## A. Zusammenspiel gemessen
Punkt 6 verlangte, die Rollen-Schichten zusammen mit `BLOCK` und `ATTACK_SET` zu messen. Das ist geschehen
(`docs/FIS-2.0-36-BESITZDAUER.md` Abschnitt E): Auf der Block-Basis wurden `MID_RUN`, `CROSS_WAIT`, `ATTACK_SET.box`/`ahead`,
`WING_PLAY`, `SHOT_RANGE` und `BOX_ATTACK` je einzeln und in Kombination gemessen – keine holt die Tore zurück, die der Block kostet.

## B. Stand aller Schalter dieses Strangs

| Schalter | Stand | Wirkung (gemessen) | Bericht |
|---|---|---|---|
| `POSSESS.exec` | **an** | verfallende KI-Pässe werden gespielt; mehr Pässe je Ballbesitz | 28 |
| `ROLE_PLAY.layoff`, `.six` | **an** | Mittelstürmer legt ab; 6er tiefer | 27, 28 |
| `HABITS.insideChance` 0,9 | **an** | Gewohnheit „nach innen“ wieder sichtbar | 28 |
| `DEEP_PASS` (nur Großfeld) | **an** | Steilpass in den Strafraum; Großfeld „ausgewogen“ 0,80 → 1,50 Tore | 30 |
| `BUILD_SAFE.gk` | **an** | kein billiger Ballverlust nach kurzem Abstoß; Aufbau-Verluste 10,9 → 8,9 | 38 |
| `ROLE_PLAY.build`, `.dist`, `.fb` | aus | IV/6er verteilen, AV rückt auf – kaum Wirkung | 27 |
| `POSSESS.keep` | aus | sicherer Pass – ohne Gewinn | 28 |
| `ATTACK_SET.ahead`/`.box` | aus | Stürmer an der Linie / in den Strafraum – im Rauschen | 25, 33 (ROADMAP) |
| `HEAD_SHOT` | aus | Kopfball in die Ecke / mehr Tempo – im Rauschen | 32 |
| `WING_PLAY` | aus | mehr Ballbesitz außen, weniger Tore | 34 |
| `CROSS_WAIT` | aus | Warten auf Abnehmer – ohne Wirkung | 34 |
| `MID_RUN` | aus | 8er läuft in den Strafraum – kaum Wirkung | 35 |
| `BLOCK` (+ `release`, `flight`) | aus | realistischer Druck, ruhiger, aber deutlich weniger Tore (Nutzer: aus) | 36 |
| `BLOCK.release`, `PRESS_RESIST` | aus | weniger Dribbelverluste, Verluste verlagern sich, weniger Tore | 31, 36 |
| `SHOT_RANGE` | aus | weniger Fernschüsse, aber Ecken und Kopfballtore brechen ein | 29 |
| `BOX_ATTACK` | aus | Läufe in die Lücke – im Rauschen | 36 |
| `BUILD_SAFE.pass` | aus | Verteidiger klärt statt kurz zu spielen – ohne Wirkung | 38 |
| `LINE_DROP` | aus | Kette sprintet zurück – ohne Wirkung | 39 |
| `LINE_TRAP.antic` | aus | vorausschauende Abseitsfalle – ohne Gewinn | 17 |
| `QUICK_PLAY`, `MARK_LOOSE`, `TRANSITION`, `PRESS_BASE` | aus | frühere Schritte, ohne Gewinn | 18–23 |

Alle ausgeschalteten Schichten bleiben im Code (Nutzerentscheid E5).

## C. Fachliche Befunde, die in den Kompendium-Abgleich gehen
1. **Dauerdruck:** Fast jeder Ballempfänger wird sofort angelaufen (Großfeld 47 % der Pässe mit Gegner < 2 m, echt etwa 10,5 % unter
   Druck). Weniger Druck senkt die Tore in allen Formaten, weil die meisten Tore nach Ballgewinnen fallen.
2. **Kurze Angriffe:** Im letzten Drittel wird nach 0,6 s geflankt; Laufwege nach vorn (8er, Außen, Stürmer) kommen zu spät. Mehr Spieler
   nach vorn zu schicken bringt deshalb wenig.
3. **Wenige Kopfball-Abschlüsse:** je Tor halb so viele Flanken, ein Drittel der Ecken, halb so viele Kopfball-Schüsse wie echt
   (`docs/FIS-2.0-33-MASSSTAB.md`).
4. **Kette:** Das Linienziel wandert mit dem Ball; die Kette steht im Mittel 6 m davor. Eine echte Kette fällt vorausschauend.
5. **Torwart:** insgesamt im echten Bereich; Schüsse aus 11–25 m gehen zu oft rein (Nutzer: so lassen).
6. **Ballverluste im Aufbau:** größter Torbringer gegen ungeordnete Abwehr (Großfeld ≈ 1 Tor je Spiel).

## D. Ergebnis
Der Strang „Verhalten der Spielerrollen und Positionen“ ist abgeschlossen. Nächster Schritt laut Nutzer (2026-12-08): Abgleich am
Fachkompendium, Kapitel für Kapitel.
