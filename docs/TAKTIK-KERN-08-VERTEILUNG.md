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

## 4. Folgerung

Im 2-×-4-min-Format passt die Verteilung der Ergebnisse schon gut zu echten Ligen (Tore, 0:0, 1:1, hohe Siege, Außenseiter).
Offen: etwas zu wenige Remis und 1:0-Spiele (Ermüdung inzwischen auf −20 % geeicht, Abschnitt 3). Die Messung dient als Bezug für alle weiteren Kern-Teile:
Jeder eingeschaltete Teil muss diese Verteilung halten (Abnahme 4 und 6).
