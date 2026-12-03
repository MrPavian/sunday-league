# Balancing & Simulation QA – 26. I23 ABSEITS AUF DEM GROSSFELD

Stand 2026-12-03. Nebenbefund aus Bericht 25 (Kopfball), Problem I23 (S3). Nutzerentscheid 2026-12-03: „I23 Abseits angehen“.

## 1. Vergleich

Bundesliga 2024/25: rund 2,4 Abseits je Mannschaft und Spiel (z. B. RB Leipzig 82 in 34 Spielen, statarea.com), also etwa 4–5 je Spiel.
Abseits sind in den fünf großen Ligen über zehn Jahre seltener geworden (Frontiers in Psychology 2021, 12:719270). Für Amateure keine Zahl.

## 2. Befund

Messskript nur im Arbeitsverzeichnis, Großfeld Niveau 5, KI gegen KI, 200 Spiele:

| | je Spiel |
|---|---|
| Abseits gepfiffen / übersehen (`offside.js` MISS) | 10,6 / 1,8 |
| beim Abspiel markierte Abseitsstellungen | 49,7 |
| Steilpässe / Pässe | 26,7 / 159 |

Gepfiffene Abseits nach Passart: Steilpass 67 %, flach 19 %, hoch/lang 12 %, Flanke 2 %. Fast immer der Adressat selbst (99 %),
fast immer ein Stürmer (99 %). Beim Abspiel im Median 1,4 m über der Linie (Viertel 0,8 / 2,2 m), nur 8 % knapp (≤ 0,5 m).

Ursache: `sim/ai.js` throughTarget wählt den Adressaten eines Steilpasses ohne Blick auf seine Stellung zur Abseitslinie.

## 3. Umsetzung

`sim/ai.js` Schalter `OFFSIDE_SENSE = { on, see }`: Steht der Adressat klar im Abseits (mehr als `LEVEL_TOL` 0,3 m über der Linie aus
vorletztem Gegner und Ball), erkennt der Passgeber das mit Chance `see` und spielt dort keinen Steilpass. see ist ein Spielwert:

| see | Tore | Schüsse | Abseits | übersehen | Steilpässe | Pässe |
|---|---|---|---|---|---|---|
| aus | 2,62 | 20,7 | 10,6 | 1,8 | 26,7 | 159 |
| 0,6 | 2,64 | 21,2 | 7,1 | 1,2 | 20,6 | 157 |
| **0,85** | 2,67 | 21,7 | **5,6** | 0,8 | 17,4 | 156 |

Gewählt **see = 0,85** (Abseits nahe 4–5; Amateure sehen die Linie seltener als Profis – Rest aus flachen und langen Pässen).

## 4. Prüfung

Gegenprobe mit neuen Seeds (1000–1639), Großfeld Niveau 5, je 640 Spiele:

| | Tore | Team 0 − Team 1 | ≥ 5 Tore | Pässe | Quote | Schüsse |
|---|---|---|---|---|---|---|
| aus | 2,57 ± 0,06 | +0,08 ± 0,07 | 10,6 % | 160 | 60,7 % | 20,9 |
| an (0,85) | 2,62 ± 0,06 | −0,11 ± 0,07 | 11,6 % | 156 | 62,8 % | 21,8 |

Tore im Rauschen. Weniger, aber sicherere Pässe (weniger Steilpässe ins Abseits). Team 0 − Team 1 verschiebt sich um rund zwei
Standardfehler; Team 0 hat in diesem Skript einen zufälligen Stärkeversatz, kein Heimvorteil – wahrscheinlich Rauschen, beobachten.

- vitest voll: 1698 / 1698 grün, Golden unverändert (Golden läuft auf dem Kleinfeld, dort gibt es kein Abseits).
- `scripts/qa-regress.mjs`: 3 Warnungen, alle Großfeld und erwartet – Pässe 155 statt 160, Quote 62,9 statt 60,2 %,
  Torverteilung χ² p = 5e-5. **Basis nicht neu geschrieben** (braucht Nutzerfreigabe).

## 5. Offen

- Regress-Basis neu schreiben (Freigabe).
- Kopfball (I7) mit weniger Abseits neu messen.
