# Taktik-Kern – 08: Ergebnisverteilung, Außenseiter, Ermüdung im 2-×-4-min-Format (2026-12-22)

Nutzerentscheide 2026-12-22: Großfeld 2 × 4 min (`PITCH_HALVES.grossfeld` 300 → 240 s); Ziel ist die **Verteilung** der Ergebnisse
und das Unvorhersehbare, nicht der Durchschnitt (`TAKTIK-KERN-01` Abnahme 6–8); Ermüdung und Tor-Ziel im Kurzformat „messen, dann
vorschlagen“ (Spec K3/K4, `REALISM-SPEC-2.0.md`).

Messung: 400 Spiele Großfeld, Niveau 5, KI-Trainer aus, Kader zufällig aus den Vorlagen, Spielweisen je Team zufällig aus den
sieben (`scratchpad/dist/dist.mjs`). Kaderstärke = Mittel der Feldspieler-Attribute der Startelf. Taktik-Kern aus.

## 1. Ergebnisverteilung

| Größe | Spiel (2 × 4 min) | Bezug (`TAKTIK-KERN-06`) | Bewertung |
|---|---|---|---|
| Tore je Spiel | 2,67 (Standardabw. 1,52) | 2,6 (England 1993–2016) bis 3,08 (Bundesliga 2016–24) | ✅ |
| Heim / Remis / Auswärts | 40,5 / 21,8 / 37,8 % | 45,5 / 24,3 / 30,2 % | Remis etwas selten; Heimvorteil hier nicht aktiv (Testspiele ohne Heimrecht) |
| 0:0 | 5,3 % | ~4,5–5,7 % (Modell/schwach belegt) | ✅ |
| 1:1 | 11,8 % | 11–12,8 % | ✅ |
| 1:0 oder 0:1 | 16,8 % | knapp 20 % | etwas selten |
| 2:1 oder 1:2 | 17,5 % | – | – |
| Tordifferenz ≥ 3 / ≥ 4 | 14,3 / 3,5 % | ~15 / ~5 % (nur Modell) | ✅ |
| 6 und mehr Tore | 4,3 % | – | Ausreißer nach oben vorhanden |

Häufigste Ergebnisse: 2:1 17,5 %, 1:0 16,8 %, 2:0 16,3 %, 1:1 11,8 %, 3:0 7,3 %, 3:1 7,0 %, 0:0 5,3 %, 3:2 4,5 %, 2:2 4,0 %, 4:1 3,0 %.

## 2. Außenseiter (Ben-Naim-Maß: Sieg des schwächeren Teams = 1, Remis = ½)

| Stichprobe | Spiele | q | Siege des Schwächeren |
|---|---|---|---|
| alle | 400 | 0,431 | 32,3 % |
| Stärkeunterschied ≥ 0,02 | 186 | 0,374 | 27,4 % |
| Stärkeunterschied ≥ 0,05 | 28 | 0,304 | 21,4 % |

Bezug: englische Liga q = 0,452, Spanne 0,40–0,45 ([Ben-Naim et al. 2006](https://arxiv.org/abs/physics/0608007)). ✅ Der
Stärkere gewinnt deutlich öfter, aber nicht sicher; je größer der Unterschied, desto seltener die Überraschung.

## 3. Ermüdung (Spec K3)

Schnelle Läufe (> 5 m/s, Spieler-Schritte) im letzten gegenüber dem ersten 15-%-Abschnitt: **−39,2 %**; mittlere Kraft der
Feldspieler am Ende 0,51. Das entspricht dem Rückgang am Ende eines **90-Minuten**-Spiels (35–45 %, Mohr 2003, Grundlage von
`STAMINA_FIT`) – in 8 Minuten widerspricht das der Spec („spürbar, aber keine künstliche 90-Minuten-Erschöpfung“).

Bezug für das Kurzformat: Nach der intensivsten 5-Minuten-Phase sinkt der Anteil hochintensiver Läufe in den folgenden 5 Minuten
um **12 %** gegenüber dem Spieldurchschnitt (vorübergehende Ermüdung; [Mohr, Krustrup, Bangsbo 2003](https://pubmed.ncbi.nlm.nih.gov/12848386/)).
Vorschlag (hergeleitet): −10 bis −15 %. **Nutzerentscheid 2026-12-22: −20 %** (alle Plätze). Umsetzung `STAMINA_FIT.k` per Bisektion
(32 Spiele je Schritt), Nachprüfung 64 Spiele je Platz:

| Platz | k vorher | k neu | Rückgang schneller Läufe | Tore je Spiel | Kraft am Ende |
|---|---|---|---|---|---|
| Großfeld | 0,63 | 0,50 | −21,6 % | 2,56 | 0,61 |
| Sportplatz | 0,65 | 0,46 | −21,6 % | 3,80 | 0,61 |
| Rasenplatz | 0,62 | 0,47 | −17,5 % | 3,89 | 0,61 |
| Ascheplatz | 0,84 | 0,84 (unverändert, lag im Ziel) | −14,6 % | 3,69 | 0,57 |
| Park | 0,78 | 0,78 (unverändert, lag im Ziel) | −19,4 % | 2,52 | 0,57 |
| Parkplatz | 0,75 | 0,57 | −20,2 % | 2,67 | 0,60 |
| Hinterhof | 0,75 | 0,49 | −17,0 % | 3,80 | 0,66 |
| Halle | 0,69 | 0,42 | −19,1 % | 2,61 | 0,67 |

Streuung bei 64 Spielen etwa ± 5 Punkte. Tests angepasst (Nutzer-OK „prüfen und anpassen“): Golden-Fingerabdrücke neu (nur die 4
Plätze mit neuem k), `kraftverlauf` Untergrenze 0,5 → 0,4, `career` Zeitlimit 40 s; Verhaltenstests mit größerer Stichprobe
nachgemessen – alle Wirkungen bestehen: `kombinieren` 9 Seeds (früh 31 → 0), `fluegelumbau` 12 Seeds (leer 64 → 13), `tiefstehen`
9 Seeds (+14 % Pässe, Schwelle +15 → +10 %), `nachruecken` 6 Seeds (9,3 → 7,0 m), Szenario-Seeds `switches` 11 → 12,
`ausweichen` 109 → 124.

## 3b. Neuer Bezug nach der Eichung der Ermüdung (400 Spiele, gleiche Seeds, 2026-12-22)

| Größe | vorher (−39 % Ermüdung) | neu (−20 %) | Bezug |
|---|---|---|---|
| Tore je Spiel (Standardabw.) | 2,67 (1,52) | 2,56 (1,63) | 2,6–3,08 |
| Heim / Remis / Auswärts | 40,5 / 21,8 / 37,8 % | 41,3 / 25,5 / 33,3 % | 45,5 / 24,3 / 30,2 % |
| 0:0 | 5,3 % | 7,0 % | ~4,5–5,7 % (Modell/schwach belegt) |
| 1:1 | 11,8 % | 13,0 % | 11–12,8 % |
| 1:0 oder 0:1 | 16,8 % | 22,5 % | knapp 20 % |
| Tordifferenz ≥ 3 / ≥ 4 | 14,3 / 3,5 % | 15,0 / 5,0 % | ~15 / ~5 % (nur Modell) |
| Außenseiter q (alle) | 0,431 | 0,435 | 0,40–0,45 |
| Schnelle Läufe letzte gegen erste 15 % | −39,2 % | −21,6 % | Ziel −20 % |

Stichprobenfehler bei 400 Spielen: Anteile um 25 % etwa ± 2,2 Punkte, um 7 % etwa ± 1,3 Punkte, Tore ± 0,08 (je ein
Standardfehler). Die Verschiebung der Remis (21,8 → 25,5 %) liegt damit im Bereich von gut einem Standardfehler der Differenz –
eine Verbesserung ist wahrscheinlich, aber nicht gesichert. **Dieser Stand ist der Bezug für alle weiteren Schritte.**

## 3c. Erste Ballberührung nach Lage (`FIRST_TOUCH`, Audit P0-1; 2026-12-22 eingeschaltet)

Code `src/sim/firsttouch.js`, eingehängt in `actions.js` (Annahme), Test `tests/ersteberuehrung.test.js`. Schalter aus: bitgleich
(`scripts/fis-hash.mjs`). Alle Faktoren sind Spielwerte; eine belastbare Quelle für die echte Fehlerquote wurde nicht gefunden.

Verunglückte Annahmen, 100 Spiele Großfeld je Spalte, gleiche Seeds, 133 Annahmen je Spiel:

| Annahme | aus | an, `air` 0,5 | an, `air` 0,2 (übernommen) |
|---|---|---|---|
| alle | 19,1 % | 18,4 % | 17,4 % |
| Ball von hinten | 30,3 % | 40,1 % | 36,3 % |
| Ball von der Seite | 18,7 % | 18,0 % | 17,1 % |
| Ball von vorn | 14,9 % | 9,8 % | 9,7 % |
| hoher Ball | 48,3 % | 68,1 % | 58,0 % |
| flacher Ball | 15,8 % | 12,9 % | 12,7 % |
| hart (9–13 m/s), Gegner < 2 m | 30,0 % | 28,5 % | 25,9 % |
| hart (9–13 m/s), Gegner ab 4 m | 31,9 % | 23,6 % | 23,8 % |

Orientierung und Flughöhe wirken klar. Beim Gegnerdruck stimmt die Reihenfolge jetzt (bedrängt schwerer als frei), der Unterschied
ist aber klein und nicht gesichert. `air` 0,5 → 0,2, weil zwei von drei verspringenden hohen Bällen beim Zuschauen unbeholfen
wirken. Eine frühere Auswertung zählte jede verunglückte Annahme doppelt (`miscontrol` kommt zusätzlich zu `touch`); die Tabelle
ist korrigiert.

Ergebnisverteilung, je 800 Spiele, gleiche Seeds:

| Größe | aus | an (`air` 0,2) | Abstand in Standardfehlern |
|---|---|---|---|
| Tore je Spiel | 2,58 | 2,70 | +1,4 |
| Remis | 27,4 % | 25,6 % | −0,8 |
| 0:0 | 7,0 % | 6,5 % | −0,4 |
| 1:1 | 13,4 % | 12,1 % | −0,8 |
| 1:0 oder 0:1 | 20,4 % | 17,8 % | −1,3 |
| Tordifferenz ≥ 3 / ≥ 4 | 14,7 / 4,5 % | 12,8 / 4,8 % | −1,1 / +0,3 |
| Außenseiter q | 0,415 | 0,434 | – |

Keine Größe weicht gesichert ab. Der auffällige Remis-Anteil der ersten 400 Spiele (31,5 % mit `air` 0,5) war Zufall: 400 neue
Spiele ergaben 21,0 %. Mit 800 Spielen ist der Bezug ohne Schalter genauer als in 3b.

Die übrigen sieben Plätze, je 100 Spiele und Spalte, gleiche Seeds:

| Platz | Tore aus → an | Remis aus → an |
|---|---|---|
| Hinterhof | 3,56 → 3,44 | 21 → 18 % |
| Parkplatz | 2,77 → 2,74 | 25 → 25 % |
| Park | 2,85 → 2,51 | 22 → 27 % |
| Ascheplatz | 3,59 → 3,90 | 24 → 21 % |
| Rasenplatz | 3,96 → 3,59 | 19 → 14 % |
| Sportplatz | 3,71 → 3,54 | 19 → 18 % |
| Halle | 2,68 → 3,09 | 28 → 23 % |

Einzeln ist kein Unterschied gesichert (höchstens 1,6 Standardfehler), zusammen ändern sich die Tore um −0,05 ± 0,10 je Spiel.
**Nutzerentscheid 2026-12-22: eingeschaltet.** Zusammen damit behoben: „zieht nach innen“ (`habits.js` `cutsInside`) galt auf der
verkehrten Seite – Rechtsfüße zogen vom rechten Flügel nach innen. Golden-Fingerabdrücke neu (alle sechs Fälle). Neuer Bezug für
Bitgleichheit: `scripts/fis-hash.mjs` ab diesem Stand.

## 4. Folgerung

Im 2-×-4-min-Format passt die Verteilung der Ergebnisse schon gut zu echten Ligen (Tore, 0:0, 1:1, hohe Siege, Außenseiter).
Mit der neuen Ermüdung (Abschnitt 3b) liegen auch Remis und 1:0-Spiele im Bereich echter Ligen. Die Messung dient als Bezug für alle weiteren Kern-Teile:
Jeder eingeschaltete Teil muss diese Verteilung halten (Abnahme 4 und 6).
