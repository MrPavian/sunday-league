# Torwart-Test (Audit P1 Punkt 9), Zwischenstand 2026-12-25 – Großfeld, Stand 952c344 (TAKE aus)

Echt: StatsBomb Open Data (WM 2022, EM 2024, erste 100 Spiele Premier League 2015/16 = 215 Spiele, 4.160 Fußschüsse aus dem Spiel, 1.360 aufs Tor).
Spiel: 96 Spiele, 1.517 Schüsse, 823 aufs Tor. Laborversuch: identische Schüsse, 400 je Feld (±2,5 Punkte), 20 m/s.

- Trefferquote der Schüsse aufs Tor insgesamt: echt 29 %, Spiel 29 %.
- Stellung, Schüsse aus 20–45°: Torwart steht neben der Linie Ball–Tormitte (zur kurzen Ecke) 8–13 m +1,5 / 13–18 m +2,1 / 18–24 m +2,8 /
  24–40 m +3,0 m; echt +0,5 / +0,4 / +0,3 / 0,0. Ab 18 m steht er 3,8 m seitlich, also neben dem Pfosten (3,66). Ursache: keeper.js `tz = ball.z * 0.4`.
- Abstand vor der Linie: 0,8–1,9 m, echt 1,6–2,4 m.
- Schüsse in die Mitte (±1,2 m), 13–18 m: Spiel 28 % (0–20°) und 53 % (20–45°, n=15), echt 15 und 11 %.
- Torwartwert ohne Wirkung bei Schüssen bis 18 m: Terzile 42/46/35 % (bis 13 m) und 42/33/40 % (13–18 m), je ±5. Labor 11 m: Wert 0,3/0,45/0,6/0,75/0,95 →
  46/56/34/44/50 % Tore. Ursache: actions.js keeperSaves prüft einmal beim Eintritt in die Reichweite; größere Reichweite (besserer Torwart) = früherer
  Eintritt = öfter noch in der Reaktionszeit (`pointBlank`). Aus demselben Grund gehen im Labor Schüsse genau auf den Mann öfter rein (52 %) als halb in die Ecke (34 %).
- Schüsse aus spitzem Winkel (> 45°): echt 18 % aller Schüsse, Spiel rund 3 %.
