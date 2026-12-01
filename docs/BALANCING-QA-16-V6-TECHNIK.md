# Balancing & Simulation QA – 16. V6a TECHNIK IM SPIEL

Stand 2026-12-01. Vorschlag V6 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I18 (S2). Nutzerentscheid 2026-11-30: erst a (Wirkung
im Spiel), danach b (Anzeige-Gewichte). Nach der ersten Diagnose (Abschnitt 1) Nutzerentscheid „Technik im Spiel stärker machen“.

## 1. Dämpfung über 1 ist nicht die Ursache

`scripts/qa-extreme.mjs --soft=` setzt `SKILL.soft` (`sim/skill.js`). Großfeld, je Fall 400 Spiele, Tordifferenz der Testmannschaft:

| Lauf | Technik +0,3 | alle Technikwerte +0,3 | alle schnell |
|---|---|---|---|
| Niveau 1, soft 0,3 | +0,22 | +1,55 | +1,16 |
| Niveau 5, soft 0,3 | −0,01 | +1,69 | +0,97 |
| Niveau 5, soft 0,6 | −0,02 | +1,64 | +0,94 |
| Niveau 5, soft 1,0 | +0,07 | +1,43 | +1,06 |

Die Dämpfung ändert nichts. Alle Technikwerte zusammen wirken stark; der einzelne Wert „Technik“ wirkt auf jedem Niveau schwach.

## 2. Einzelwerte im Vergleich

Neue Fälle `plus_<Wert>`: ein Wert +0,3 für alle Feldspieler (Tempo, Ausdauer, Körper höchstens 0,98). Je Fall 400 Spiele, SE ±0,09.

| Wert +0,3 | Großfeld Niveau 1 | Großfeld Niveau 5 | Rasenplatz (7er) Niveau 1 |
|---|---|---|---|
| Technik | +0,22 | −0,01 | +0,26 |
| Passen | +0,35 | +0,14 | +0,24 |
| Schuss | +0,28 | +0,68 | +0,43 |
| Zweikampf | +0,61 | +0,40 | +0,63 |
| Kopfball | +0,02 | +0,11 | +0,17 |
| Körper | +0,18 | +0,15 | +0,32 |
| Ausdauer | +0,21 | +0,21 | +0,11 |
| Tempo | +0,62 | +0,70 | +0,29 |

Durchschnitt der Feldspieler: Technik 0,44 (Niveau 1), 0,62 (Niveau 3), 0,91 (Niveau 5).

## 3. Wo Technik wirkt (Ballverluste nach Ursache)

Großfeld, je 200 Spiele, normaler Kader gegen denselben Kader mit Technik +0,3; Werte je Spiel der Testmannschaft (Messskript nur im
Arbeitsverzeichnis, zählt Ereignisse aus `m.events`).

| | Niveau 1 vorher → nachher | Niveau 5 vorher → nachher |
|---|---|---|
| Annahmefehler | 12,1 → 7,5 | 11,7 → 6,8 |
| davon Ballverlust | 1,5 → 0,8 | 1,1 → 0,6 |
| Luftlöcher | 5,2 → 3,6 | 4,9 → 3,6 |
| Tricks versucht | 1,2 → 8,3 | 3,5 → 6,0 |
| davon misslungen | 0,7 → 3,4 | 1,7 → 2,1 |
| Ball beim Dribbeln per Grätsche verloren | 4,3 → 4,7 | 6,0 → 6,4 |
| Schüsse | 10,4 → 11,3 | 10,6 → 11,9 |
| Tore | 1,41 → 1,51 | 1,40 → 1,38 |

Befund:
- Technik verhindert viele Annahmefehler und Luftlöcher, die aber selten den Ball kosten.
- Wer besser dribbelt, läuft öfter in Grätschen – und gegen die Grätsche half Technik nicht: Traf sie den Ball, war er immer weg
  (`sim/tackles.js resolveTackles`). Beim Stochern zählt Technik dagegen schon.
- Bessere Techniker versuchen viel mehr Tricks, rund 40 % misslingen und geben den Ball meist ab (Abschnitt 6).

## 4. Umsetzung: Technik gegen die Grätsche

- `sim/tackles.js`: Schalter `SLIDE_DODGE = { on, k, max: 0.5 }`, `slideDodge(grätschender, dribbler)` =
  k × (Technik − Zweikampf bis 1) + k × (Unterschied über 1, wie `contest` beim Stochern), zwischen 0 und max.
- Trifft eine Grätsche den Ball und steht der Dribbler dran (wie beim Stochern: höchstens 1 m vom Ball), zieht er ihn mit dieser
  Chance weg und springt über das Bein: kein Ballgewinn, kein Kontakt mit dem Dribbler.
- Nur wer technisch besser ist als der Grätschende, kann ausweichen; bei gleichem Wert ändert sich nichts.
- k ist ein Spielwert (Messung Abschnitt 5), max ein Spielwert (höchstens jede zweite Grätsche geht ins Leere).
- `scripts/qa-extreme.mjs --dodge=k` (0 = aus).

## 5. Einstellung

Großfeld, Tordifferenz der Testmannschaft; „gleich“ = Tore je Spiel bei zwei gleichen Kadern.

| k | Technik +0,3 Niveau 1 (400) | Technik +0,3 Niveau 5 (800) | Zweikampf +0,3 Niveau 1 | Zweikampf +0,3 Niveau 5 | Tore gleich Niveau 1 | Tore gleich Niveau 5 (800) |
|---|---|---|---|---|---|---|
| aus | +0,17 | +0,08 | +0,60 | +0,31 | 2,81 | 2,69 |
| 0,5 | +0,26 | +0,16 | +0,47 | +0,55 | 2,67 | 2,51 |
| **1** | **+0,34** | **+0,21** | +0,47 | +0,54 | 2,60 | 2,50 |

- Die erste Messung (Niveau 5, Kader 0–99) zeigte bei k = 0,5 weniger Tore (2,79 → 2,36). Gegenprobe mit Kadern 100–299:
  2,58 / 2,66 / 2,50 – kein Rückgang, Rauschen.
- Regressionsprüfung schnell gegen die Basis: k = 0,5 0 Warnungen, 1 Hinweis (7er Passquote 65,3 % statt 64,3 %, z 2,6);
  k = 1 0 Warnungen, 2 Hinweise (7er Passquote z 2,7; 5er Korrelation Stärke–Ergebnis z 2,0). Tore und Fouls unverändert
  (Großfeld 2,73 / 7,42 je Spiel, Basis 2,79 / 7,38).
- Gewählt: **k = 1** (Spielwert, hergeleitet: größte Wirkung ohne Nebenwirkung auf Tore und Fouls).
- Wirkung klein: Technik +0,3 bringt jetzt rund +0,2 bis +0,35 Tore je Spiel, Zweikampf und Tempo weiter rund +0,5.

## 6. Prüfung

- vitest 1 686 Tests: grün bis auf Golden (gewollt, neu geschrieben) und `tests/xg38.test.js` (xG je Tor in 6 Spielen 1,69, Grenze
  < 1,6; vorher 1,51). Gegenprobe 100 andere Spiele: 1,04 mit und ohne Schalter. Mit Freigabe (Nutzer 2026-12-01) Grenze < 1,8.
- Neu `tests/slideDodge.test.js` (3 Tests). Golden neu geschrieben (`scripts/golden.mjs`).

## 7. Teil 2: Tricks nur mit Aussicht (gemessen, Schalter aus)

- `sim/tricks.js`: Erfolgschance als `trickOdds(m, p, victim, opt)` (Formel unverändert), Schalter `TRICK_SENSE = { on: false, min }`:
  Die KI versucht einen Trick nur, wenn er gegen diesen Gegner mindestens mit `min` gelingt. `qa-extreme.mjs --trick=min` (0 = aus).
- Messung mit Teil 1 (k = 1), Großfeld, je Fall 400 Spiele (SE ±0,08–0,10), Tordifferenz Technik +0,3; min 0,9 = KI ohne Tricks:

| min | Niveau 1 | Niveau 5 | Tore gleich Niveau 1 | Tore gleich Niveau 5 |
|---|---|---|---|---|
| aus | +0,36 | +0,15 | 2,60 | 2,50 |
| 0,5 | +0,15 | +0,14 | 2,71 | 2,40 |
| 0,6 | +0,31 | +0,17 | 2,86 | 2,48 |
| 0,7 | +0,23 | +0,11 | 2,82 | 2,75 |
| 0,9 | +0,28 | +0,11 | 2,82 | 2,81 |

- Befund: kein Unterschied mit Richtung, auch nicht ganz ohne Tricks. Misslungene Tricks kosten den Ball, gelungene bringen ihn
  am Gegner vorbei – unterm Strich neutral. **Schalter aus**, Code bleibt für spätere Messungen. Golden unverändert.

## 8. Offen

- Technik +0,3 wirkt mit Teil 1 rund +0,15 bis +0,35 Tore je Spiel, Zweikampf und Tempo rund +0,5. Weitere Hebel (Annahme unter
  Druck, Passen aus dem Dribbling) wären eigene Schritte; die Annahmefehler kosten heute selten den Ball (Abschnitt 3).

- Danach V6b: Anzeige-Gewichte (`RATING_WEIGHTS`, I10).
