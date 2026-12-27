# Taktik-Kern 29: Wechselzeiten der KI (2026-12-27)

Aufgefallen beim vierten Offiziellen (`TAKTIK-KERN-27-GESPANN.md`): Die KI wechselt zu früh. Schalter `SUB_LATE` (`src/sim/squad.js`), aus =
bitgleich wie vorher, nur Großfeld. Test `tests/wechselzeiten.test.js`.

## 1. Ursachen

1. Die KI wechselt, sobald einer unter 0,45 Kraft fällt. Das ist im Schnitt zum ersten Mal in Minute 45 der Fall.
2. In der Pause wechselt sie nie: Die Erholung (0,25) ist schon gutgeschrieben, wenn sie prüft, wer müde ist.
3. Sie tauscht einen Spieler je Unterbrechung. In den Profiligen gibt es drei Gelegenheiten, also höchstens drei Wechsel.

## 2. Lösung

- Vor der Pause wechselt die KI nur, wenn einer unter 0,2 Kraft fällt; Verletzte immer (`from`, `hard`).
- In der Pause zählt die Kraft vor der Erholung (`pause`).
- Sind zwei müde, tauscht sie beide auf einmal (`pair`).
- Die Nachspielzeit-Tafel rechnet mit den neuen üblichen Zahlen je Hälfte (Tore und Wechsel): 1 und 7 statt 3 und 4 (`FOURTH.typ`).

Die eigene Mannschaft wechselt weiter nur auf Wunsch des Trainers.

Dabei behoben, auf allen Plätzen:

- Wer gleichzeitig eingewechselt wurde, stand rund eine Sekunde im anderen. Jetzt stehen sie nebeneinander (1,3 m), auch die Ausgewechselten.
- Bei Wechseln zum Anstoß (Pause, nach einem Tor) lief das Abklatschen mitten auf dem Feld. Das entfällt, weil dort schon alle auf ihren Plätzen
  stehen.

## 3. Messung

Großfeld, KI gegen KI, je 576 gleiche Spiele mit der Regel der 3. Liga:

| | vorher | nur später | später, Pause, Doppelwechsel | echt |
|---|---|---|---|---|
| Gelegenheiten im Schnitt (Minute) | 45 / 60 / 79 | 63 / 71 / 80 | 52 / 70 / 77 | 56 / 71 / 81 |
| Wechsel nach der Pause | 59 % | 99 % | 99 % | 98 % |
| Mehrfachwechsel | 1 % | 2 % | 30 % | 38 % |
| Wechsel je Mannschaft | 2,5 | 2,5 | 2,9 | 4,6 |
| Tore je Spiel | 2,15 | 2,03 | 2,06 | |
| Spiele mit 0 oder 1 Tor | 37 % | 37 % | 37 % | |
| Spiele mit 5 und mehr Toren | 5,2 % | 4,9 % | 5,9 % | |
| knappe Spiele | 73 % | 72 % | 74 % | |

Echt: [WM 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC11308656/), Minuten aus der Gruppenphase.

In der Kreisliga (Stufe 6, 144 Spiele) wechselt die KI genauso (53 / 70 / 77). Über alle 720 Spielpaare fallen 0,12 ± 0,11 Tore weniger, die
Verteilung bleibt.

Abseits (gepfiffen oder übersehen, 216 Spiele): 0,92 je Spiel, vorher 1,14.

## 4. Offen

- Die KI nutzt drei statt echt viereinhalb Wechsel: Sie wechselt nur Müde aus, und nur auf die eigene Position. Taktische Wechsel gibt es nicht.
- Kleinere Plätze sind nicht gemessen und bleiben wie bisher.
