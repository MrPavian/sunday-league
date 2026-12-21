# FIS 2.0 – 46: Warum Flügelspiel und Doppelpass nicht wirken (Ursachenanalyse, 2026-12-21)

Auftrag (Nutzer): „Gehen wir analytisch an die Sache, finde heraus, woran es liegt, warum man es nicht steuern kann.“ Vorher waren
sieben Bausteine für Flügelspiel und Doppelpass einzeln gemessen ohne Wirkung (Abschnitte 21–24 in FIS-2.0-45-ANGRIFF-2.md).
Alle Messungen Großfeld, Niveau 5, KI-Trainer aus, Skripte im Arbeitsordner (`shotctx`, `fargoal`, `stylepairs`, `matchup`).

## 1. Woher kommen die Tore? (120 Spiele, 2899 Schüsse)

| Herkunft des Schusses | Anteil | Tore je Schuss | Entfernung | Platz zum nächsten Gegner |
|---|---|---|---|---|
| ohne Pass (Dribbling, Abpraller, Standard) | 46 % | 13,7 % | 20,7 m | 2,9 m |
| nach Pass | 29 % | 10,5 % | 23,7 m | 3,3 m |
| nach Steilpass | 13 % | 13,4 % | 22,2 m | 4,2 m |
| nach Doppelpass | 4,5 % | 8,5 % | 24,9 m | **1,7 m** |
| Kopfball nach Flanke | 4,2 % | **4,9 %** (xG 11,4 %) | 8,8 m | 3,3 m |
| Fuß nach Flanke | 2,4 % | 31 % | 9,7 m | 4,0 m |

Tore je Schuss nach Entfernung (Tor dem letzten Schuss zugeschrieben): unter 16,5 m 22,8 %, 16,5–22 m 18,2 %, 22–30 m 5,6 %;
13,7 Schüsse je Spiel aus 22–30 m (57 % aller Schüsse). Opta (Premier League, Quelle in `actions.js`): im Strafraum 13–15 %,
von außerhalb 3–4 %. Aus 22–30 m gehen 57 % aufs Tor; bei 94 % der Fern-Tore griff der Torwart ein und wurde geschlagen
(Ballgeschwindigkeit ~25 m/s zählt in der Formel mehr als die Entfernung).

## 2. Gegenmittel-Matrix (je 200 Paare, Stil statt „ausgewogen“, gleicher Gegner)

| Gegner | Flügelspiel | Kurzpass | Konter |
|---|---|---|---|
| ausgewogen | Tore +0,03, Gegentore −0,20 | Tore −0,01, Gegentore −0,27* | – |
| mauert | Tore +0,06 | Tore −0,03, Gegentore −0,23* | **Tore +0,58*, Schüsse +3,8*** |
| presst hoch | Tore −0,03 | Tore −0,23 | Tore +0,27, Schüsse +2,1* |

Direktes Spiel mit frühem Abschluss ist das beste Angriffsmittel gegen jeden Gegner – auch gegen die Mauer, wo es real umgekehrt ist.
Kurzpass wirkt (weniger Gegentore), aber nur defensiv.

## 3. Geprüfte Ursachen

| Ursache | Befund | Versuch | Ergebnis |
|---|---|---|---|
| Fernschüsse zu gut | 16,5–22 m 18 %, 22–30 m 5,6 %, zu viele | `FAR_SHOT.keep` (Torwart schlägt Fernschüsse seltener) + `SHOT_RANGE.cap` 24 m | Fernschüsse 4,1 %, nur 5,3 je Spiel; Tore 3,00 → 2,86; Stile trotzdem ±0 (Flügel +0,07, Kurzpass −0,14) |
| Abwehr ohne Reaktionszeit | Manndeckung zielt jeden Schritt auf die aktuelle Stelle; Läufer nach Doppelpass hat 1,7 m Platz | `DEF_REACT` 0,4 s (dazu oben) | Flügel +0,05, Kurzpass −0,09 – ohne Wirkung |
| Kopfbälle zu schwach | 4,9 % statt xG 11,4 % | noch offen | – |

## 4. Schluss

Die Schalter für einzelne Laufwege und Pässe können nicht wirken, solange (a) direkter Abschluss aus der Distanz sich mehr lohnt als
Herausspielen und (b) das Angriffsspiel keinen Unterschied zwischen Gegnern macht (Mauer vs. hohe Linie). Die neuen Schalter
`FAR_SHOT` (actions.js) und `DEF_REACT` (ai/team.js) sind gebaut und aus (bitgleich). Lösungsplan: siehe ROADMAP 62.

## 5. Warum gerade „Konter“ gegen die Mauer gewinnt (je 200 Paare)

- Konter schießt öfter, nicht besser: 18,0 statt 14,3 Schüsse je Spiel (aus allen Entfernungen, auch unter 16,5 m +1,2), gleiche
  Trefferquote je Entfernung.
- `shoot` im Stil wirkt auf dem Großfeld nicht: Die Schussreichweite (`ai/decide.js` rawRange) liegt dort für jeden Spieler über der
  Kappe von 30 m (`BIG_RANGE_CAP`) – jeder Feldspieler schießt bis 30 m, egal wie gut er schießt und welcher Stil gilt (Konter mit
  shoot 0 statt 1: identisches Ergebnis). Darum 57 % der Schüsse aus 22–30 m.
- Lange Bälle tragen einen Teil: Konter ohne lange Bälle (long 0,1 statt 0,55) gegen die Mauer +0,41 statt +0,58 Tore; der Rest
  kommt aus den hoch stehenden Stürmern (fwdHold 0,22).
- Flache Schüsse wurden nie geblockt (Blocken nur bei 0,7–1,7 m Ballhöhe, 0,4 m an der Körpermitte). Schalter `SHOT_BLOCK` (aus):
  flacher Schuss bis 0,75 m am Verteidiger vorbei, Chance 0,5 je Verteidiger. Konter gegen Mauer damit +0,57 (unverändert),
  Flügelspiel gegen Mauer −0,03 – allein ohne Wirkung.

## 6. Kern

Die KI wählt den Schuss nicht nach seinem Wert: Bis 30 m wird geschossen, sobald die Lage es zulässt, für alle gleich. Weil auch ein
Schuss aus 25 m (5,6 %) mehr bringt als der weitere Ballbesitz, gewinnt, wer am meisten schießt. Herausspielen (Flügel, Doppelpass)
verschiebt Schüsse nur nach hinten. Lösung im nächsten Schritt: Schusswahl nach Chancenwert (xG der Lage gegen den Wert der besten
Alternative), dazu Fernschüsse geeicht (`FAR_SHOT`), dann die Gegnerabhängigkeit neu messen.

## 7. Schusswahl nach Chancenwert (`SHOT_VALUE` in `ai/decide.js`, aus)

Die KI schießt nur, wenn die Chance (shotXg) mindestens `min` wert ist (weniger bei Stil-Schusswillen, gutem Schützen, unter Druck).
Zusammen mit `FAR_SHOT.keep` 1, je 120 Spiele (Tore/Spiel, Schüsse/Spiel; je Band Schüsse/Spiel und Tore je Schuss):

| Variante | Tore | Schüsse | unter 16,5 m | 16,5–22 m | 22–30 m |
|---|---|---|---|---|---|
| bisher | 3,00 | 24,2 | 7,0 · 22,8 % | 3,5 · 18,2 % | 13,7 · 5,6 % |
| min 0,07 | 2,70 | 22,7 | 7,2 · 26,7 % | 3,9 · 13,5 % | 11,6 · 2,1 % |
| min 0,10 | 2,91 | 21,6 | 7,7 · 25,2 % | 5,6 · 13,7 % | 8,3 · 2,5 % |

Gegenmittel-Matrix mit min 0,10 (je 200 Paare, Stil statt ausgewogen): gegen Mauern – Flügel Tore −0,11, Gegentore −0,29*;
Konter Tore +0,36*, Schüsse +4,1*; Kurzpass Tore −0,19, Schüsse beider Seiten −1,1*. Gegen hohes Pressing – Konter Tore +0,18,
Schüsse +2,9*. Konter erspielt gegen die Mauer echte zusätzliche Chancen (auch mit Schusswahl nach Wert); Flügelspiel und Kurzpass
weiterhin nicht. Offen: woher Konter die Chancen gegen die Mauer bekommt (Ballgewinne, Umschalten, hoch stehende Stürmer).
