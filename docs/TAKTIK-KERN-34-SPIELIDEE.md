# Taktik-Kern 34: Eingespielte Spielidee (ROADMAP 66, 2026-12-31)

Auftrag: Was die Mannschaft über Wochen übt, sitzt. Ein plötzlicher Wechsel der Spielweise bringt erst einmal Fehler.

## 1. Wie lange dauert das wirklich?

| Beobachtung | Quelle |
|---|---|
| 58 Trainerwechsel der Premier League 2020–2025: Bei 31 festigte sich die Spielidee messbar, bei den meisten davon in der ersten Saisonhälfte | [Hooker 2025, Hudl](https://static.hudl.com/craft/performance-insights-research-stage/2025/The-Manager-Bounce_-From-Immediate-Shock-to-Tactical-Identity-Sean-Hooker.pdf) |
| Je kürzer die Zeit bis zum ersten Spiel, desto ähnlicher spielt die Mannschaft noch wie unter dem Vorgänger; große Umstellungen hatten fast immer eine volle Vorbereitung | ebenda |
| Profis bewegen sich am Ende einer vierwöchigen Vorbereitung abgestimmter als am Anfang | [Folgado u. a. 2018](https://dspace.uevora.pt/rdpc/handle/10174/21985) |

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

