# FIS 2.0 – Phase 0: Ist-Audit

Stand 2026-12-03, Repository `MrPavian/sunday-league` (Commit `4594c35`). **Nur gelesen und gemessen. Keine Datei im Repository
geändert.** Freigegeben 2026-12-03 (Nutzer: „Ja“ zu Phase 1).
Grundlage: `src/sim/` (59 Dateien, 12 633 Zeilen), `src/intel/` (7 Dateien, 543 Zeilen), `src/render/` (10 425 Zeilen),
265 Testdateien, 74 Skripte, frühere Audits (`docs/ADVANCED-FOOTBALL-SYSTEM-00-ENGINE-AUDIT.md`, Balancing-QA 01–26).
Kein echtes Android-Gerät; alle Zeiten aus Node 22 im Container.

Kennzeichnung wie im Masterprompt: **MEASURED** (gemessen), **DERIVED** (aus Code/Messung abgeleitet), **MODELED** (Annahme).

---

## 0. Kurzfassung

- **Die Engine ist eine gute Grundlage und kein Neubau-Fall.** Deterministisch (60 Hz, ein RNG je Spiel), echte Ball- und
  Körperphysik, Regeln (Abseits, Fouls, Vorteil), Standards, Spielplan aus Stil + Befehlen mit Umsetzungsqualität, Lage-Erkennung
  und KI-Trainer, Analytics mit MEASURED/DERIVED/MODELED, Regressions- und Golden-Tests. Die Render-Schicht trifft keine
  Entscheidungen und zieht keinen Zufall aus der Simulation.
- **Team AI existiert, aber als Rollenvergabe je Schritt, nicht als Absicht.** `ai.js updateTactics` vergibt 60-mal je Sekunde
  neu Jäger / Absicherer / zweiter Presser / Zone / Mann / Läufer. Es gibt keinen Mannschaftszustand „Spielphase“, keine
  dynamische Formation, keine Aufgaben mit Dauer.
- **Player AI existiert, ist aber allwissend und rollenarm.** Jeder Spieler sieht alle 22 Positionen exakt. Die Wahrnehmungs-
  werte (Antizipation, Übersicht, Stellungsspiel) gibt es schon in den Spielerdaten (`mind.js`), die Schicht ist aber
  ausgeschaltet. Nur vier Rollen (gk/def/mid/fwd), keine Außen/Zentrum-Rollen.
- **Entscheidung und Ausführung sind nicht sauber getrennt.** `aiDecide` (ai.js) entscheidet „Pass“, aber *welcher* Mitspieler,
  wählt erst `pass()` in `actions.js` mit eigener Bewertung – oft ein anderer als der, der den Pass ausgelöst hat.
- **Größter Gewinn:** (1) Wahrnehmung über die vorhandenen `mind`-Werte, (2) eine Mannschaftsabsicht mit vier Spielphasen,
  (3) feinere Rollen aus der Formation, (4) eine gemeinsame Bewertung von Raum und Passweg statt sechs verschiedener Faustregeln.
- **Grenze:** Rechenzeit. Großfeld 2,9 s je Spiel, `updateTactics` allein 16 % (MEASURED). Hintergrundspiele der eigenen Liga
  laufen mit voller Engine – jede neue Rechnung je Schritt wirkt mal Spiele je Spieltag.

---

## 1. Bestandsaufnahme der KI-Systeme

### 1.1 Ablauf eines Schritts (`src/sim/match.js` step, Z. 205 ff., `stepMatch` Z. 181)

1. Ballphysik in Sonderphasen, Verletzungen (`knocks.js stepKnocks`).
2. **Team AI:** `updateTactics(m, dt)` (`ai.js:88`) – Aufgaben für beide Mannschaften nach `m.tactics[id]`.
3. **Player AI:** je Spieler `humanIntent` (match.js:437) / `keeperIntent` (`ai.js:1503`) / `outfieldIntent` (`ai.js:877`) →
   Bewegungswunsch oder Grätsche.
4. **Bewegung:** `movePlayer` (`actions.js:37`, Trägheit `INERTIA`), `separatePlayers`.
5. **Zweikampf/Regeln:** `stepContactFouls` (fouls.js), `resolveTackles` (tackles.js:131).
6. **Ausführung:** `tryExecute` (`actions.js:160`: Pass `pass()` Z. 366, Schuss `shoot()` Z. 215), `keeperSaves`, `headerTouch`,
   `bodyBlock`, `dribbleTouch`, `carryBall`, Abseits `checkOffside` (offside.js).
7. `stepBall` (ball.js) → Tor/Aus/Pfosten.
8. Nach dem Schritt (`stepMatch` Z. 193–203): Schiri, Statistik, Nerven, **Protokoll** `stepLog`, **Analytics**,
   **Lage-Erkennung** `stepSituations`, Co-Trainer, Umschalt-Regeln (`switches.js`), **KI-Trainer** `stepAiCoach`.

### 1.2 Inventar (nach FIS-Komponenten)

| FIS-Komponente | Vorhanden in | Stand |
|---|---|---|
| Match Context | `m` aus `createMatch` (match.js), `m.ball`, `m.players`, `m.pass`, `m.combo`, `m.setPiece`, `m.defLine`, `m.lostAt`, `m.backPass`, `m.carry`, `m.log` (matchlog), `m.situations` | vorhanden, aber verstreut: rund 20 Felder werden ad hoc an `m` und `p` gehängt (z. B. `p.supportSpot`, `p.boxState`, `p.cutAt`, `p.holdUp`, `p.runStart`, `m.crossCall`, `m.lineStep`) |
| Team Intelligence | `ai.js updateTactics/holdLine/anchor`, `plan.js planMods/commitment/execution`, `tactics.js STYLES/SYSTEMS`, `aicoach.js`, `situations.js`, `intel/matchplan.js` | teilweise: Stil + Befehle wirken, Rollen je Schritt; keine Phasen, keine Absicht mit Dauer |
| Player Intelligence | `ai.js outfieldIntent/aiDecide/supportSpot/throughTarget/carryIntent/chooseTackle`, `profiles.js`, `habits.js`, `mind.js`, `nerves.js`, `mentality.js`, `tricks.js` | teilweise: viele Verhaltensweisen, aber allwissend, `mind` aus |
| Tactical Coordination | `updateTactics` (Set `taken` bei der Zonendeckung, ein Jäger, ein Absicherer, ein zweiter Presser), `m.combo` (Doppelpass), `m.crossCall` (aus), `supportSpot` (−1 je Mitspieler < 3 m) | rudimentär |
| Action Evaluation | `aiDecide` (Reihenfolge fester Regeln mit Zufall), `pass()` Zielwahl (Bewertung aller Mitspieler), `passRisk` (Wettrennen Ball gegen Gegner), `shotOn`, `throughTarget`, `chooseTackle` | vorhanden, aber als Kaskade „wenn … dann mit Chance …“, nicht als Vergleich von Optionen |
| Movement Execution | `actions.js movePlayer` (INERTIA: Antritt, Bremsen, Drehrate), `stateMove` (tackles.js), `carryBall`, `dribbleTouch`, `holding.js` | gut |

---

## 2. Abhängigkeiten

```
match.js ──► ai.js ──► plan.js ──► tactics.js, formation.js, position.js, bonds.js
   │          │  ├──► combos.js ──► plan.js, profiles.js
   │          │  ├──► actions.js (INERTIA, keeperBox, shortGame …)   ◄── Kreis: actions.js importiert aus ai.js (aiSkill, keeperReaction, laneScore, WIDE_LANE, LONG_THROW, FREE_KICK)
   │          │  ├──► mind.js, profiles.js, habits.js, tricks.js, bonus.js, skill.js, offside.js, ball.js
   │          │  └──► coach.js (Zurufe)
   ├──► actions.js ──► ball.js, profiles.js (pressureChaos), mind.js, skill.js, bonds.js
   ├──► tackles.js, fouls.js, referee.js, offside.js, setpieces.js
   └──► matchlog.js → situations.js → aicoach.js / coachfeed.js (lesen nur, wirken über plan.js setOrder)
            └──► analytics.js (liest nur)
career/* ──► intel/* (Saisonsummen, kein Engine-Zugriff) ──► Matchplan vor dem Spiel (plan.js-Befehle)
render/* ──► liest m (Positionen, Zustände, Ereignisse); Import aus sim nur Konstanten/Hilfen (habits.footOf, tackles.GET_UP,
             tricks.ACRO/TRICKS, squad, players.attackDir, incidents, ground, shelter, bonds) – keine Entscheidung, kein m.rng
```

- `three.js` wird in `src/sim` nirgends importiert (geprüft, kein Treffer).
- `render/reactions.js:463`: Variation nur aus Kennungen, „nie aus match.rng“ – Darstellung beeinflusst den Spielverlauf nicht.
- `plan.js planTarget` ist ausdrücklich ohne Cache-Zugriff, „die Oberfläche darf den Spielverlauf nicht beeinflussen“.

---

## 3. Player-AI-Funktionen (vorhanden)

| Funktion | Ort | Nutzt | Bemerkung |
|---|---|---|---|
| Entscheidung am Ball | `ai.js aiDecide:1167` | Lage, Stil, Profile, Technik, Passen, Schwierigkeit, Zufall | feste Reihenfolge: Ecke → Rücken zum Tor (Ablage/Behaupten) → Rückpass von der Grundlinie → Flanke (3 Regeln) → Schuss → Fernschuss → Doppelpass → Steilpass → langer Ball → Flanke → Befreiungsschlag → Pass unter Druck → freier Mann |
| Bedenkzeit | `outfieldIntent:951` | Technik, Tempo-Befehl, Schwierigkeit | Amateure entscheiden langsamer – gut |
| Dribbeln | `carryIntent:1017` | Gegner vorn, Flügel, Gewohnheit „zieht nach innen“, Stil | weicht seitlich aus, behauptet, verzögert |
| Freilaufen | `supportSpot:799`, `SUPPORT_FREE` | Anker, 17 Kandidaten, Abstand zu Gegnern, Passlinie, Mitspieler < 3 m, Spielmacher sucht Raum | alle 1,0–1,4 s neu, zugestellt nach 0,3 s neu |
| Steilpass | `throughTarget:1369` | Wettrennen Läufer gegen Verteidiger und Torwart, Tempo, Sprinter-Profil, Abseits (`OFFSIDE_SENSE`, neu I23) | gut, rein physisch |
| Flanke | `crossIntoRaw:1114` | Läufer im Strafraum, Lage | `BOX_ATTACK` (aus) |
| Kombination | `combos.js` | Doppelpass, Ablage, Rückpass in den Rückraum, Profile, Befehl „Kombinieren“ | zwei Spieler, keine Dritter-Mann-Kombination |
| Zweikampf | `chooseTackle:1411`, `tackles.js` | Tackling, Technik (`SLIDE_DODGE`), Boden, Gelb, Derby | gut |
| Abpraller | `ANTICIPATE`, `reachSpot:554` | Flugbahn, Tempo, Reaktion 0,2 s | erst *nach* dem Abpraller, nicht vorher |
| Torwart | `keeperIntent:1503`, `actions.js keeperSaves:675` | Reaktion aus `keeping`, Winkel verkürzen, Eins gegen eins, Flanken abfangen, Abwurf | gut; kein Mitspielen, keine Absicherung hinter hoher Linie |
| Persönlichkeit | `profiles.js` (9 Profile), `habits.js` (Fuß, nach innen), `bonus.js`, `bonds.js` | wirken auf Passwahl, Dribbeln, Streuung unter Druck | wirken überwiegend als Wahrscheinlichkeit, wenige als anderes Verhalten |
| Wahrnehmung | `mind.js` (`anticipation`, `vision`, `positioning`) | Fehler-Modell: Reaktion, Steilpass übersehen, freien Mann übersehen, Stellungsfehler | **Schalter aus** (`MIND.on = false`, mind.js); Werte existieren in allen Spielständen |
| Druck | `profiles.js pressureOn:94` | nächster Gegner < 2,2 m | ohne Richtung, ohne Zahl der Gegner |
| Taktische Disziplin | `plan.js adherence:162` | Technik, Passen, Kraft, Position, Ex-Profi, Meckerer | wirkt nur auf Befehls-Umsetzung der Mannschaft (Mittel), nicht auf Positionstreue des Einzelnen |
| Müdigkeit | `actions.js STAMINA`, `FATIGUE_DEF` (aus) | Tempo, Passstreuung | nicht auf Entscheidungen, Konzentration, Reaktion |
| Fehler | Streuung aus Technik/Passen/Druck/Müdigkeit (`pass()` sigma Z. 535), `nerves.js`, `ground.js` (Buckel), Annahme `dribbleTouch` | entsteht aus der Lage – gut, keine Ergebnisboni |

## 4. Team-AI-Funktionen (vorhanden)

| Funktion | Ort | Stand |
|---|---|---|
| Spielstil (7 Stile) | `tactics.js STYLES` | Ballbesitz/Kurzpass ✓, Direkt/Konter ✓, Flügel ✓, Hohes Pressing ✓, Mauern ✓; Positionsspiel, Gegenpressing, Mittelfeldpressing nur über Befehle bzw. fehlen |
| Befehle (9 Gruppen) | `plan.js ORDER_EFFECTS` | Aufbau, Angriffsweg, Seite, Pressinghöhe (hoch/mittel/tief), Lenken, Seite absichern, Form, Tempo, Risiko – wirken als Stellgrößen, mit Umsetzung `execution` |
| Systeme | `tactics.js SYSTEMS` (4er–11er, je 3–4) | feste Ankerpunkte; im Spiel umstellbar (`setSystem`) |
| Positionierung | `anchor:672` | Anker + Ballhöhe + Stil; mit Ball: Abwehr hinter dem Ball, Außen breit (`STRETCH`), Stürmer an der letzten Linie, ballnaher AV schiebt (`overlap`), Restverteidigung (`staysBack`) |
| Pressing | `updateTactics:161–241` | Jäger + Absicherer + zweiter Presser (Radius 14/11/9 m), hohes Pressing: Absicherer geht mit; Lenken nach außen/Zentrum |
| Abwehrlinie | `LINES`, `holdLine:54` | gemeinsame Linie, Abstand zum Ball je Druck, Schritt nach Rückpass; nur Großfeld (`pitch.offside`) |
| Umschalten | `CAUGHT_TIME`, `m.lostAt`, `lurking`, `fwdHold` | nur implizit: wer vor dem Ball stand, ist 0,7 s raus; Stürmer lauert |
| Standards | `setpieces.js`, `ai.js` Ecke, Einwurf, weiter Einwurf, Freistoß-Varianten | gut, mit Messungen belegt |
| Anpassung im Spiel | `situations.js` (12 Lagen) → `aicoach.js` (Personas) → `setOrder` | fair (gleiche Information wie der Mensch), wirkt über dieselben Befehle |
| Vor dem Spiel | `intel/matchplan.js`, `intel/core.js`, `intel/philosophy.js` | Gegenmittel gegen Handschrift, gemessene Wirkungen |

## 5. Koordinationsmechanismen

| Mechanismus | Ort | Grenze |
|---|---|---|
| Genau ein Jäger je Team, Adressat eines Passes läuft allein | `updateTactics:134–158` | gut gegen Ballknäuel |
| Zonendeckung mit Übergabe (`taken`) | `updateTactics:208–239` | gierig nach Rollenreihenfolge, nicht optimal zugeordnet |
| Abwehrlinie auf eine Höhe | `holdLine` | nur Höhe, keine Übergabe, kein Herausrücken/Zurückfallen als Signal |
| Doppelpass / Ablage | `m.combo` (combos.js) | zwei Spieler |
| Ecke, Einwurf, weiter Einwurf | `cornerSpots`, `throwInOffers`, `longThrowSpots` | gut |
| Freilaufen ohne Doppelung | `supportSpot:850` | nur Strafe −1 für Mitspieler < 3 m (gegen aktuelle Position, nicht gegen deren Laufziel) |
| Kopfballduell bei gegnerischer Flanke | `updateTactics:352–371` | gut |

Es gibt **kein** gemeinsames Register „wer übernimmt welchen Raum / welche Aufgabe“, keine Absprache über Laufziele.

---

## 6. Was fehlt (gemessen am Masterprompt)

| FIS-Punkt | Stand | Beleg |
|---|---|---|
| 5.1 Match Context als eine Sicht | fehlt (verstreute Felder) | s. 1.2 |
| 6.2 Vier Spielphasen | fehlt als Zustand; nur Ballbesitz + `lostAt` | `updateTactics:96`, AFS-00 2.A |
| 6.3 Dynamische Formation (3-2-5, 4-4-2 gegen den Ball) | fehlt | `anchor` = Anker + Skalare |
| Feinrollen (AV/IV, Sechser/Achter/Zehner, Flügel) | fehlt | nur `gk/def/mid/fwd`; `position.js:11` |
| 6.4 Raumkontrolle, Passwege öffnen/schließen | fehlt (nur Abstandsregeln) | `supportSpot`, `pass()` |
| 7.1 Wahrnehmung (Blick, Sichtfeld, Entfernung) | fehlt; Fehler-Modell aus | `mind.js MIND.on=false` |
| 7.2 Entscheidung als Optionsvergleich | teilweise (Kaskade) | `aiDecide` |
| 7.4 Individuelle Disziplin | fehlt je Spieler (nur Mannschaftsmittel) | `plan.js adherence/execution` |
| 9 Pitch-Control-Modell | fehlt | – |
| 10 Läufe: Dritter Mann, Unterlaufen, Gegenbewegung, Bindungslauf, Halbraum | fehlen; vorhanden: Tiefe, Entgegenkommen, Hinterlaufen (AV), Strafraum, Doppelpass | `anchor`, `combos.js` |
| 11 Pressing: dritter Mann schließt Passweg, Auslöser | fehlt; Auslöser wurden 2026-11-20 gebaut und ohne Wirkung wieder entfernt | `ai.js:40–41` |
| 11 Gegenpressing | fehlt (nach Ballverlust ist man 0,7 s „raus“) | `CAUGHT_TIME` |
| Pressingresistenz | fehlt (nur Streuung unter Druck) | `pressureChaos` |
| 12 Abseitsfalle bewusst | teilweise (Schritt nach Rückpass) | `LINES.step` |
| 14 Zweite Bälle *vor* dem Abpraller | fehlt (nur danach) | `ANTICIPATE` |
| 16 Torwart: Mitspielen, Absichern hinter hoher Linie | fehlt | `keeperIntent` |
| 17 Müdigkeit → Konzentration/Entscheidung | fehlt (`FATIGUE_DEF` aus) | `actions.js:627` |
| 19 Analytics: Pressingerfolg, Umschaltgeschwindigkeit, Kompaktheit, Läufe | teilweise (Linien und Spitze in `matchlog` samples; Packing, Druckpässe, zweite Bälle in `analytics.js`) | `analytics.js FIELDS` |

## 7. Doppelte oder konkurrierende Logik

1. **Passentscheidung an zwei Stellen.** `aiDecide` findet einen freien Mitspieler (`open`, ai.js:1349) und löst damit einen Pass
   aus; `pass()` (actions.js:380–445) wählt dann mit eigener Bewertung aus allen Mitspielern im Blickkegel – nicht
   zwingend den gefundenen. Entscheidung und Ausführung sind vermischt.
2. **„Unter Druck“ sieben Mal verschieden:** `pressureOn` 2,2 m (profiles.js:94), `underPressure` 2,2 m nach vorn (ai.js:1328),
   `pressedA` 2,2 m (1231), `pressed` 2,5 m (1240), `pressed` 1,8 m (actions.js:401), `LINES.pressDist` 3,5 m, `BACK_MARK` 2,2 m.
3. **Passweg frei? sechs Modelle:** `passRisk` (Wettrennen, actions.js:345), `laneFree` (combos.js), `supportSpot` 1,2 m,
   `pass()` 1,4 m, `throughTarget` 1,3 m (lofted), `openMate` 1,5 m.
4. **Laufgeschwindigkeit fünf Mal nachgebaut:** `4.6 + 2.6·pace` in `reachSpot`, `receiveSpot`, `arriveScale`,
   `throughTarget` (mit ×1,25 und „schnell“) – die echte Bewegung (`movePlayer` actions.js:48/83) rechnet mit Trägheit, Kraft und
   Eigenschaft anders. Vorhersage und Wirklichkeit laufen auseinander.
5. **Flugbahn-Vorhersage drei Mal:** `reachSpot`, `receiveSpot`, Flankenabfangen in `keeperIntent` – je eigene Schleife über
   `flightPath`.
6. ~~Trainer-Charaktere doppelt~~ – Korrektur 2026-12-03: `intel/philosophy.js` liest `PERSONAS` aus `sim/aicoach.js` und ergänzt nur; keine Doppelung.
7. **Zwei Dinge heißen „Profil“:** `sim/profiles.js` (Spielweise) und `intel/profiles.js` (Saisonstatistik).
8. **Abseitslogik in drei Schichten:** Klemme an der Linie (`anchor:751`, `OFFSIDE_MARGIN`), Ausnahme für getimte Läufe
   (`timedRun`), Passgeber sieht Abseits (`OFFSIDE_SENSE`).
9. **Abgeschaltete Schichten (Schaltschuld):** `MIND`, `ZONE_SHIFT`, `BOX_ATTACK`, `BIG_CROSS`, `HEAD_REACH`, `CROSS_DUEL`,
   `FATIGUE_DEF`, `FREE_MAN`, `TRICK_SENSE`, `SHOT_RANGE`, `DEV_SPREAD`, `TALENT_SHARES` – gemessen ohne Wirkung, Code bleibt.
   Jede liest dieselben Zustände und erschwert neue Arbeit.

## 8. Performance-Risiken (MEASURED, 3 Spiele je Platz, Seeds 500–502, KI gegen KI, Standardlänge)

| Platz | Spieler je Team | Sim-Dauer | ms je Spiel | µs je Schritt |
|---|---|---|---|---|
| Hinterhof | 4 | 180 s | 728 | 61 |
| Rasenplatz | 7 | 300 s | 845 | 41 |
| Sportplatz | 9 | 480 s | 1 703 | 53 |
| Großfeld | 11 | 600 s | 2 862 | 71 |

Profil Großfeld (Eigenzeit; `step` enthält eingebettete Hilfsfunktionen): `step` 22 %, **`updateTactics` 16 %**, `movePlayer`
9 %, `stepMatch` 8 %, `supportSpot` 5 %, Speicherbereinigung 5 %, `outfieldIntent` 3 %.

- Hauptkosten sind Schleifen „jeder gegen jeden“ je Schritt (`updateTactics` baut `m.tactics` 60× je Sekunde komplett neu,
  sortiert Listen, ruft `anchor` je Spieler).
- `supportSpot`: 17–25 Kandidaten × 22 Spieler je Neuwahl.
- Die eigene Liga läuft im Hintergrund mit voller Engine (`career/bgsim.js`). Ein Spieltag mit 6–8 Großfeldspielen kostet
  in Node etwa 20 s (DERIVED); auf dem Handy mehr. Grenze aus AFS-00: höchstens +10 % je Spiel für neue Schichten.
- **Folgerung:** Wahrnehmung, Raumbewertung und Mannschaftsabsicht **nicht je Schritt für alle**, sondern
  (a) bei Entscheidungen (am Ball: wenige Male je Sekunde), (b) mit fester Taktung (z. B. Absicht 4× je Sekunde),
  (c) nur auf Kandidatenpunkten, nie auf einem Raster.

## 9. Test- und Messinfrastruktur

| Masterprompt-Test | Vorhanden | Fehlt |
|---|---|---|
| A Individuelle Klasse | `scripts/qa-attr.mjs`, `qa-attr-exp.mjs`, `tests/xg38`, Bericht 04/16 | Verhaltensmaße (Entscheidungen, Laufwege) statt nur Tore |
| B Mannschaftstaktik | `scripts/tactics-matrix.mjs`, `qa-tactics.mjs`, `orders-check*.mjs`, `tests/orders.test.js` | – |
| C Taktische Disziplin | – | ganz |
| D Pressing | `pressure-audit.mjs`, `tests/presse.test.js`, `pressure.test.js` | Pressing gegen Kurzpass vs. direkt als feste Matrix |
| E Spielstärke | `strength-*`, `qa-league.mjs`, `rating-validate.mjs` | Verhaltensmaße |
| F Umschalten | – | ganz (Ballgewinn/-verlust je Zone) |
| G Spielformate | alle Skripte laufen je Platz; `qa-regress.mjs` (Großfeld + Kleinfeld) | – |
| H Reproduzierbarkeit | `tests/golden.test.js`, `scripts/determinism.mjs`, `golden.mjs` | – |
| I Performance | `scripts/engine.mjs`, Profil wie oben | fester Grenzwert-Test |

Weitere: 265 Testdateien (vitest, zuletzt 1698/1698 grün), E2E (`scripts/e2e/`), `qa-regress.mjs` mit Basis und χ²-Vergleich,
`play-audit.mjs` (Freilaufen), `wing-audit.mjs`, `corner-check.mjs`, Spielprotokoll + Analytics als Messquelle.

---

## 10. Antworten auf die zehn Punkte des Auftrags

### 1. Was gut funktioniert
- Determinismus, fester Takt, ein RNG, eigener RNG für den KI-Trainer (`aicoach.js` `m.coachRng`), Golden-Test.
- Physik: Ball mit Luftwiderstand, Effet, Boden; Körper mit Trägheit (`INERTIA`); Passsicherheit als Wettrennen (`passRisk`).
- Spielplan-Architektur: Stil → Befehle → Umsetzung je Mannschaft (`planMods`) – **eine** Stelle, an der Taktik zusammenläuft.
- Faire KI-Trainer: gleiche Information, gleiche Befehle (`situations.js`, `aicoach.js`, `intel/matchplan.js`).
- Messkultur: jede Schicht mit Schalter, Messung gegen den alten Stand, Berichte, Regressionsbasis.
- Trennung Simulation / Darstellung sauber.

### 2. Was nur teilweise umgesetzt ist
Wahrnehmung (Werte da, Schicht aus), Spielphasen (implizit), Pressing (zwei Mann, kein Passweg-Schließer, keine Auslöser),
Abseitsfalle (nur Rückpass-Schritt), Umschalten (0,7 s raus), Disziplin (nur Mannschaftsmittel), Profile (meist
Wahrscheinlichkeiten), Torwart (kein Mitspielen), Analytics (keine Pressing-/Umschaltmaße).

### 3. Was fehlt
Mannschaftsabsicht mit Phasen, dynamische Formation, Feinrollen, Raum-/Druckmodell, Dritter-Mann- und weitere Läufe,
Gegenpressing, Positionierung vor zweiten Bällen, Müdigkeit auf Entscheidungen, Tests C und F.

### 4. Doppelstrukturen
Abschnitt 7 (neun Punkte); am wichtigsten: Passentscheidung an zwei Stellen, sieben Druck-Definitionen, sechs Passweg-Modelle,
fünf Tempo-Formeln.

### 5. Architekturgrenzen
- `ai.js` (1 641 Zeilen) mischt Mannschaft, Spieler, Torwart, Standards und Abseits; Zustand liegt ungeordnet auf `m` und `p`.
- Aufgaben werden je Schritt neu vergeben – keine Absicht mit Dauer, kein Gedächtnis außer Einzelfeldern.
- Vier Grundrollen reichen nicht für „AV hinterläuft, Sechser sichert ab, Achter in den Halbraum“.
- Entscheidungen lesen die exakte Welt (allwissend).
- Rechenbudget je Schritt ist knapp (Hintergrundspiele).

### 6. Was unbedingt erhalten bleiben muss
Determinismus und Golden; Spielstands- und Speicherformat (keine neuen Pflichtfelder; `mind`-Werte existieren schon);
`planMods`/`setOrder` als einziger Taktik-Eingang (Mensch, KI-Trainer, intel); faire Information für die CPU; die
gemessenen Einstellungen aus Balancing-QA (Heimvorteil, Halbzeiten, Abseits, Verletzungen, `SLIDE_DODGE` …); Ballphysik und
`INERTIA`; Standards; Lage-Erkennung und Analytics; Render ohne Entscheidungen; Rechenzeit im Rahmen.

### 7. Größter Gameplay-Gewinn (geschätzt, MODELED – erst Messung zeigt es)
1. **Wahrnehmung + eine Passentscheidung:** Der Ballführende wählt aus dem, was er sieht (Übersicht, Blickrichtung, Entfernung,
   Druck), und `pass()` führt nur noch aus. Sichtbar: Spielmacher findet den Pass, der schwache Spieler nur den naheliegenden.
2. **Spielphasen + Mannschaftsabsicht:** Gegenpressing nach Ballverlust, geordneter Rückzug, Aufbau-Struktur – sichtbar
   unterschiedliche Mannschaften.
3. **Feinrollen aus der Formation** (ohne neue Spielerdaten): erst damit sind Hinterlaufen, Halbraum, Sechser-Absicherung
   formulierbar.
4. **Gemeinsame Raum- und Passwegbewertung** (leicht, auf Kandidatenpunkten): ersetzt sechs Faustregeln, macht Freilaufen und
   Pressing (Passweg schließen) konsistent – und dürfte auch die Strafraumbesetzung (offen: I7 Kopfball) verbessern.

### 8. Integration Team AI ↔ Player AI
- **Team Intent** je Mannschaft, gerechnet mit fester Taktung (Vorschlag 4 Hz) aus vorhandenen Signalen: Phase (Besitz,
  Verlust vor < x s, Gewinn vor < x s, Gegnerbesitz), Spielstand/Zeit, `planMods`, Lage (`situations`). Inhalt: Phase,
  Formhöhe/Breite/Kompaktheit, Pressing-Ziel (Ballführer, Lenkrichtung), Aufgabenliste mit Dauer (z. B. „rechte Seite
  überladen“, „Raum hinter AV sichern“). **Abgeleitet, keine zweite Wahrheit** – jederzeit aus `m` neu berechenbar.
- **Aufgabenvergabe** aus dem Intent an Rollen (nicht an feste Spieler), in `updateTactics` – mit Gedächtnis (Aufgabe bleibt,
  bis sie erledigt oder ungültig ist).
- **Player Intent**: Der Spieler bekommt die Aufgabe, prüft sie mit seiner Wahrnehmung und darf abweichen (Disziplin aus
  `adherence` je Spieler, Profil, Müdigkeit). Abweichungen werden als Ereignis gemeldet; die Team AI sieht sie beim nächsten Takt
  (z. B. AV attackiert zu früh → Innenverteidiger sichert).
- **Koordination** über ein kleines Register je Team: belegte Laufziele/Räume und Aufgaben (wer hat was) – ersetzt die
  heutige „−1 bei Mitspieler < 3 m“.

### 9. Erweitern oder neu
| Erweitern | Neu (nur bei klarer Trennung) |
|---|---|
| `ai.js` → aufteilen ohne Verhaltensänderung (Mannschaft, Freilaufen/Läufe, Entscheidung am Ball, Torwart, Standards) | `sim/intent.js` – Spielphasen und Team Intent (abgeleitet) |
| `plan.js` (Stil/Befehle bleiben Quelle; Intent liest sie) | `sim/perception.js` – was ein Spieler sieht (nutzt `mind`-Werte, Blickrichtung, Entfernung, Druck) |
| `mind.js` (Werte bleiben, Wirkung neu über Wahrnehmung) | `sim/space.js` – leichte Raum-/Passwegbewertung auf Kandidatenpunkten (ersetzt die Faustregeln aus Abschnitt 7) |
| `combos.js` (Dritter Mann, Steil-Klatsch-Tief) | `sim/roles.js` – Feinrollen aus `formationEntry` (Seite, Tiefe), keine neuen Spielerdaten |
| `profiles.js`, `habits.js` (Verhalten statt nur Chance), `actions.js pass()` (nur Ausführung) | Testskripte für C (Disziplin) und F (Umschalten) |
| `analytics.js` (Pressingerfolg, Umschaltzeit, Kompaktheit, Läufe) | |

### 10. Priorisierter Plan

| Schritt | Inhalt | Prüfung | Grund für die Reihenfolge |
|---|---|---|---|
| 1 | Phase 1: Architekturkonzept (Datenfluss, Taktung, Schnittstellen, Messkonzept) | Freigabe | Auftrag |
| 2 | Messrahmen: Tests C und F bauen, Basis für A–I mit heutigem Stand festhalten (inkl. Rechenzeit) | Basis steht | ohne Vorher keine Wirkung messbar |
| 3 | `ai.js` aufteilen, Doppelungen aus Abschnitt 7 (Tempo, Druck, Flugbahn) zusammenführen – **bitgleich** (Golden unverändert) | Golden, Regress | sichere Grundlage, nichts am Spiel |
| 4 | Feinrollen (`roles.js`) – zunächst nur lesend | Golden | Voraussetzung für Aufgaben |
| 5 | Spielphasen + Team Intent (Schalter) | Tests B, D, F, I | Kern der Mannschafts-KI |
| 6 | Wahrnehmung + eine Passentscheidung (Schalter) | Tests A, E, H, I | größter sichtbarer Unterschied gute/schwache Spieler |
| 7 | Raum- und Passwegbewertung (Schalter) | Tests A, B, I | macht 5 und 6 konsistent |
| 8 | Freilaufen/Läufe, Pressing (dritter Mann, Gegenpressing), Abwehrkette/Abseitsfalle, Umschalten | je Schalter | Reihenfolge Masterprompt Phase 3 |
| 9 | Disziplin/Fehler/Müdigkeit, Torwart, Animationen | je Schalter | baut auf 5–8 auf |

Abweichung von der Phase-3-Reihenfolge des Masterprompts: **Feinrollen und Messrahmen vorziehen** – ohne Rollen lassen sich die
Aufgaben (Phase 2) nicht formulieren, ohne Basis nicht messen. Raumkontrolle nach Wahrnehmung, weil die Wahrnehmung bestimmt,
welche Kandidaten überhaupt bewertet werden (spart Rechenzeit).

**Offen aus Balancing-QA, Vorschlag:** I7/I14 (Kopfballtore) geht in Schritt 7/8 auf (Strafraumbesetzung); V10, I6, I9, I11/I12
sind Karriere-/Balance-Themen und laufen unabhängig weiter, wenn gewünscht.

---

## 11. Risiken

- **Balance:** Jede Schicht verschiebt Tore, Passquoten, Stärkezusammenhang; die Regressbasis wird mehrfach neu zu schreiben sein
  (jeweils mit Freigabe).
- **Rechenzeit:** Großfeld 2,9 s je Spiel in Node; Grenze +10 % je Schicht vorschlagen, Test I als Pflicht.
- **Spielstände:** Neue Werte nur ableiten, nie speichern (wie `mind`, Profile, Gewohnheiten).
- **Aufteilen von `ai.js`:** nur bitgleich, sonst ist jede spätere Messung verunreinigt.
- **Kein echtes Android-Gerät** im Test – Rechenzeit und Bildrate auf dem Handy prüft der Nutzer am Ende.
