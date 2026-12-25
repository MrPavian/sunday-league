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

## Ursache und Entwurf `KEEP` (keepreal.patch, Schalter aus, Basis Zweig arbeitsstand ohne TAKE an)

- Tore im Spiel sind ähnlich platziert wie echt; unecht sind die Paraden: 32 % mit mehr als 2,5 m Abstand zur Schussbahn (echt 1 %), 24 % an Bällen, die
  ohnehin vorbeigingen. Dafür treffen Schützen zu genau: 62 % der Schüsse aufs Tor mehr als 1,5 m vom Torwart weg, echt 22 %.
- Modell aus 1.604 echten Schüssen aufs Tor (466 Tore, mit Kopfbällen): logit = −0,321 + 2,01·Abstand Torwart–Schussbahn (m) − 0,253·Weg (m) + 0,997 (über 1,7 m)
  − 1,442 (Kopfball). Standardfehler 0,16 / 0,12 / 0,017 / 0,21 / 0,21.
- Mit der heutigen Zielgenauigkeit gäbe das 4,5 statt 2,5 Tore aus Fußschüssen; deshalb gehört KEEP.aim (Zielbereich) dazu, noch einzumessen.
- Labor, 11 m zentral, Mitte / halb / Ecke: vorher 52 / 34 / 56 %, KEEP 9 / 59 / 91 %. Torwartwert 0,3 / 0,45 / 0,6 / 0,75 / 0,95: vorher 46 / 56 / 34 / 44 / 50 %, KEEP 69 / 63 / 59 / 49 / 45 %.
- Offen: KEEP.aim einmessen (Tore gleich), Quoten nach Entfernung im Spiel, Ecken (weniger Paraden an Bällen neben das Tor), Test, 800 Spiele, Suite.
