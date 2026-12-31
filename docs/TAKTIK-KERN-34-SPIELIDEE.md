# Taktik-Kern 34: Eingespielte Spielidee (ROADMAP 66, 2026-12-31)

Auftrag: Was die Mannschaft über Wochen übt, sitzt. Ein plötzlicher Wechsel der Spielweise bringt erst einmal Fehler.

## 1. Wie lange dauert das wirklich?

| Beobachtung | Quelle |
|---|---|
| 58 Trainerwechsel der Premier League 2020–2025: Bei 31 festigte sich die Spielidee messbar, bei den meisten davon in der ersten Saisonhälfte | [Hooker 2025, Hudl](https://static.hudl.com/craft/performance-insights-research-stage/2025/The-Manager-Bounce_-From-Immediate-Shock-to-Tactical-Identity-Sean-Hooker.pdf) |
| Je kürzer die Zeit bis zum ersten Spiel, desto ähnlicher spielt die Mannschaft noch wie unter dem Vorgänger; große Umstellungen hatten fast immer eine volle Vorbereitung | ebenda |
| 30 Profis bewegen sich am Ende einer vierwöchigen Vorbereitung abgestimmter als am Anfang (gelesen: Zusammenfassung) | [Folgado u. a. 2018](https://rdpc.uevora.pt/handle/10174/21985) |

Wie viele Fehlpässe eine ungewohnte Spielweise mehr bringt, hat niemand gemessen. Die Stärke der Wirkung ist deshalb ein Spielwert.

## 2. So ist es gebaut (Schalter `DRILL`, aus)

- Jede Spielweise hat beim eigenen Verein einen Stand von 0 bis 1. Was am Anfang oder in einem alten Spielstand eingestellt ist, sitzt schon (1).
- Eine neue Spielweise beginnt bei 0,3, „Ausgewogen“ bei 0,6. Mit dem üblichen Training sitzt sie nach etwa acht Wochen. Mehr Trainingstage und der
  neue Schwerpunkt „Spielidee“ (anderthalbmal so schnell, dafür 10 % weniger Entwicklung) gehen schneller, die Sommerpause zählt wie vier Wochen.
- Was nicht mehr gespielt wird, verblasst langsam.
- Im Spiel (`sim/drilled.js`): Die Werte der Spielweise liegen näher an „Ausgewogen“, und die Pässe streuen mehr. Beides nur beim eigenen Verein;
  Gegner beherrschen ihre feste Spielweise.
- Anzeige: Taktiktafel („Zu 45 % eingespielt … noch etwa 5 Trainingswochen“), eine Nachricht in der Gruppe, wenn sie sitzt.
- Tests: `tests/spielidee.test.js`.

## 3. Messung

Beide Mannschaften spielen dieselbe Spielweise, eine beherrscht sie nur zu 30 %. Dieselben Startwerte mit und ohne.

**Erste Fassung** (`err` 0,3): 1.200 Spiele (Park, Rasenplatz, Großfeld; Kurzpassspiel und Hohes Pressing) – Tordifferenz −0,05 ± 0,07, die Pässe
kommen höchstens einen Prozentpunkt seltener an. Man merkt nichts, obwohl die Taktiktafel mehr Fehlpässe ankündigt.

**Regler** (Kurzpassspiel zu 30 %, 40 Spiele Rasenplatz und 20 Großfeld je Wert):

| `err` | Pässe an, Rasenplatz (sonst 64 %) | Pässe an, Großfeld (sonst 70 %) | Tordifferenz Rasenplatz / Großfeld |
|---|---|---|---|
| 0,3 | 63 % | 70 % | +0,42 ± 0,48 / +0,05 ± 0,47 |
| **1 (gewählt)** | **61 %** | **68 %** | **−0,30 ± 0,45 / −0,50 ± 0,44** |
| 2 | 58 % | 64 % | −0,57 ± 0,41 / −0,65 ± 0,38 |

Gewählt ist 1: Man merkt den Wechsel in den ersten Wochen, aber er entscheidet kein Spiel allein. Eine Quelle für die Stärke gibt es nicht, der Wert
bleibt ein Spielwert. Bestätigung mit 1.200 Spielen: läuft.

## 4. Testspiele vor der Saison (ROADMAP 67, Schalter `FRIENDLY` in `src/career/friendlies.js`, an seit dem 2026-12-31, Nutzer-OK)

- Vor dem ersten Spieltag stehen bis zu drei Gegner zur Wahl: einer aus der Liga darunter, einer aus der eigenen, einer aus der Liga darüber.
  Gespielt wird auf dem eigenen Platz, an der Seitenlinie oder im Liveticker, freiwillig.
- Es zählt nichts: keine Tabelle, kein Geld, keine Einsätze, keine Karten, keine Kraft für den ersten Spieltag. Verletzen kann man sich trotzdem.
- Die eingestellte Spielweise sitzt danach besser, wie nach einer Trainingswoche. Wer aus der A-Jugend bei der Ersten mittrainiert, spielt mit und
  bekommt Note und zwei Wochen Reife.
- Wie viele Testspiele Amateure machen, ließ sich nicht belegen. Drei ist ein Spielwert.
- Tests: `tests/testspiele.test.js`.
