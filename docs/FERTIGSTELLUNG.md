# Wann ist Sunday League fertig? (ROADMAP 69)

Entwurf vom 2026-12-31. Drei Listen mit einem Vorschlag je Zeile. Der Nutzer entscheidet Punkt für Punkt, ganz am Ende, wenn alles andere
durch ist. Bis dahin ändert sich hier nur, was erledigt oder dazugekommen ist.

## 1. Muss noch rein

| Nr. | Was | Warum |
|---|---|---|
| 1 | ✅ Punkt 68 (Einzelaufgaben und Standards) eingeschaltet | Nutzer-OK 2026-12-31, ebenso 63 (neue Spielweisen) und 66 (Spielideen) |
| 2 | Entscheid zu den Lebenswegen (Punkt 79) | gebaut, ausgeschaltet, Texte warten auf Freigabe |
| 3 | Test auf einem echten Android-Gerät (Punkt 15), dabei Akku und Wärme (Rest von 72) und die Wartezeit „Spieltag läuft …“ nach dem Abpfiff: Browserversion einmal normal, einmal mit `?worker` am Ende der Adresse. Ist es damit spürbar kürzer, wird das Rechnen im Hintergrund (`BGSIM`) eingeschaltet, sonst fällt es weg | kann nur der Nutzer, hier gibt es kein Gerät |
| 4 | Fester Schlüssel für die App | ohne ihn muss man vor jedem Update deinstallieren und verliert die Karriere auf dem Gerät |

## 2. Wird poliert

| Nr. | Was | Umfang |
|---|---|---|
| 5 | Bewegungen, Rest von 74: ✅ Annahme mit der Sohle, ✅ Mitnahme und Grätsche von vorn und hinten (ist schon da). Übrig: Der Torwart rollt den Ball nie, er wirft ihn; das müsste das Spiel selbst ändern (Vorschlag: weglassen) | S |
| 6 | ✅ Oberschenkel-Annahme im Lauf: Der Standfuß rutscht nur noch halb so weit (2026-12-31) | S |
| 7 | Plätze, Rest von 73: ✅ Umgebung und Mähmuster des eigenen Platzes wählbar, Kunstrasen und Platzname in der Vorschau (2026-12-31) | S |
| 8 | ✅ Neun Ersatzspieler ab der 3. Liga (2026-12-31) | S |
| 8a | ✅ Trainingsbeteiligung (2026-12-31) | S |
| 9 | Nationalteam: ✅ Unparteiischer aus einem dritten Land, Stolz in der Kabine (2026-12-31); übrig nur Feinheiten beim Europapokal (Töpfe, Prämien) | S |
| 10 | ✅ Geräusch, wenn der Ball in den Fangzaun fliegt (2026-12-31) | S |
| 11 | ✅ Wechsel im Liveticker zählen die Wechselfenster mit (2026-12-31) | S |

## 3. Fällt weg (Vorschlag)

| Nr. | Was | Warum |
|---|---|---|
| 12 | 43 ausgeschaltete Versuche am Spielverhalten (Liste unten) | gemessen, ohne Nutzen oder mit Nachteil; sie machen den Code nur länger |
| 13 | Dialekt, Herkunft und Vereinsnamen je Region | viel Text, wenig Wirkung aufs Spiel |
| 14 | Auto in 3D | kommt in keiner Spielszene vor |
| 15 | Vereinsgelände als eigener 3D-Ort | groß (L), das Vereinsheim erfüllt den Zweck |

**Zu Nr. 12, die 43 Schalter.** Beim Löschen ändert sich am Spiel nichts, es bleibt bitgleich. Die Berichte in `docs/` bleiben als Beleg.

- Angriff: `ATTACK_SET`, `BIG_CROSS`, `BOX_ATTACK`, `CARRY_WAIT`, `CATCH_UP`, `CROSS_DUEL`, `CROSS_WAIT`, `FREE_MAN`, `HEAD_REACH`, `HOLD_WAIT`,
  `MID_RUN`, `PUSH_UP`, `QUICK_PLAY`, `SHOT_RANGE`, `SPACE`, `SPRINT`, `TRICK_SENSE`, `WING_PLAY`, `WING_TEAM`
- Abwehr: `BLOCK`, `BLOCK_UP`, `DEEP`, `DEF_REACT`, `INTENT`, `LINE_DROP`, `MARK_LOOSE`, `PRESS_BASE`, `PRESS_COUNT`, `PRESS_RESIST`, `READ_OPP`,
  `TRANSITION`, `ZONE_SHIFT`
- Kopf und Kraft: `COMEBACK`, `FATIGUE_DEF`, `KEEPER_STEP`, `LEAD`, `MFAT`, `MIND`, `PERCEPTION`, `STAMINA_CURVE`, `TIRED`
- Karriere: `DEV_SPREAD`, `TALENT_SHARES`
