from ideen import *
import collections
r=lesen(); byg=collections.defaultdict(list)
for x in r: byg[x['g']].append(x)
f=lambda v:f"{v:.2f}".replace('.',',')
cnt=collections.Counter(x['emp'] for x in r); st=collections.Counter(x['st'] for x in r)
o=[]
o.append(f"""# 02 – Bewertung der Einzelideen

Stand: 2027-01-01, Spielstand `c3d3fca`. Alle {len(r)} Ideen aus dem Auftrag, jede mit acht Noten und **einer** Empfehlung.
Bestandsaufnahme: [01](01_CURRENT_STATE_AUDIT.md), Ausarbeitung: [03](03_GAMEPLAY_SYSTEMS.md), Reihenfolge: [09](09_IMPLEMENTATION_ROADMAP.md).

## Wie bewertet wurde

| Kürzel | Kriterium | Gewicht | 10 bedeutet |
|---|---|---:|---|
| G | Gameplay | 25 % | führt zu spannenden Entscheidungen |
| L | Langzeit | 25 % | wirkt nach vielen Saisons noch |
| I | Immersion | 15 % | fühlt sich nach Amateurfußball an |
| O | Originalität | 10 % | hat man so noch nicht gesehen |
| M | Machbarkeit | 10 % | passt ohne Umbau in den Code |
| A | Aufwand | 5 % | sehr viel Arbeit, zählt **umgekehrt** (11 − A) |
| S | Abhängigkeit | 5 % | braucht viele andere Teile, zählt **umgekehrt** (11 − S) |
| W | Wartbarkeit | 5 % | leicht zu pflegen |

- Die Noten sind **Einschätzungen**, keine Messwerte. Sie stützen sich auf die Funde in 01 und die Läufe in [07](07_LONG_TERM_SIMULATION.md).
- G, L, I und O bewerten die fertige Idee in diesem Spiel. M, A, S und W bewerten den **Rest**, der noch zu tun wäre.
- Eine hohe Note bei KEEP heißt: gut, und es ist nichts zu tun. Die Reihenfolge der Arbeit steht in 09.
- Stand: *vollständig*, *teilweise*, *nur Ereignis* (kommt als Text oder Einzelereignis vor), *fehlt*. Was zu einem Stand gehört, belegt 01.
- **PM-01 bis PM-20** sind die Arbeitspakete aus 03, 04 und 09.

## Ergebnis auf einen Blick

| Empfehlung | Anzahl | Bedeutung |
|---|---:|---|
| KEEP | {cnt['KEEP']} | ist gut, so lassen |
| EXPAND | {cnt['EXPAND']} | ausbauen |
| REWORK | {cnt['REWORK']} | da, aber falsch gebaut |
| MERGE | {cnt['MERGE']} | geht in einem anderen Paket auf |
| LATER | {cnt['LATER']} | erst, wenn die Grundlage steht |
| OPTIONAL | {cnt['OPTIONAL']} | hübsch, aber nicht wichtig |
| DROP | {cnt['DROP']} | nicht bauen |

Stand heute: {st['V']} vollständig, {st['T']} teilweise, {st['E']} nur als Ereignis, {st['N']} fehlen. **Über die Hälfte der Ideen ist also schon im Spiel.**
Der Modus braucht nicht mehr Systeme, sondern Folgen, die länger halten.

### Die 15 wichtigsten Arbeiten nach Note

| Rang | Idee | Gruppe | Note | Empfehlung |
|---:|---|---|---:|---|""")
top=sorted((x for x in r if x['emp'] in('EXPAND','REWORK')),key=lambda x:-x['wert'])
seen=set(); i=0
for x in top:
    if x['idee'] in seen: continue
    seen.add(x['idee']); i+=1
    o.append(f"| {i} | {x['idee']} | {x['g']} | {f(x['wert'])} | {x['emp']} |")
    if i==15: break
o.append("\nDoppelte Nennungen (Vereinschronik, Vereinsmuseum und Vereinsheim stehen im Auftrag in zwei Gruppen) sind in der Rangliste nur einmal gezählt.\n")
for g,name,fazit,_ in GRUPPEN:
    o.append(f"## {g} – {name}\n\n{fazit}\n\n| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |\n|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|")
    for x in byg[g]:
        o.append('| '+' | '.join([x['idee'],STAND[x['st']],*map(str,x['p']),f"**{f(x['wert'])}**",x['emp'],x['grund']])+' |')
    o.append('')
o.append("""## Was bewusst nicht gebaut werden sollte

| Idee | Warum nicht | Stattdessen |
|---|---|---|
| Social Media | anderer Ton, altert schnell, gleiche Aufgabe wie Chat und Zeitung | Montagsausgabe und Mannschaftschat |
| Merchandise-Verwaltung | Kleinkram ohne Fußball | Fanshop als Ausbau |
| Spielerberater als System | längere, nicht bessere Verhandlungen | einzelne Anliegen am Schreibtisch |
| Marketingverantwortlicher | ein Klick mehr, keine Entscheidung | Termine mit Sponsoren |
| Gemeindepokal | noch ein Wettbewerb ohne eigene Idee | Benefiz- und Legendenspiel (PM-17) |
| Vereinsauflösung als Karriereende | nimmt dem Spieler die eigene Geschichte | Finanzkrise mit mehreren Auswegen (PM-19) |

## Die sieben Prüffragen (Regel 4) für die fünf stärksten Pakete

| Frage | PM-01 Nachfolge | PM-02 Gedächtnis | PM-06/07 Wahl und Präsidium | PM-09 lange Ketten | PM-15 Jugend → Amt |
|---|---|---|---|---|---|
| Spannende Entscheidung? | wer übernimmt, wann | nein, ist Grundlage | wen hole ich, wen verprelle ich | heute bequem oder morgen richtig | wen bitte ich ins Amt |
| Langfristige Folgen? | ja, 20 weitere Saisons | ja, für alles andere | ja, drei Saisons je Amtszeit | ja, 2 bis 10 Saisons | ja, 15 bis 20 Saisons |
| Neue Situationen? | neuer Charakter im Amt | ja, Rückkehr und Rückblick | Gegner mit Gründen | ja | ja |
| Mehr als eine Zahl? | ja | ja | ja, Personen | ja | ja |
| Verständlich? | sofort | unsichtbar, nur Wirkung sichtbar | ja, jeder kennt Wahlen | braucht „Weißt du noch“-Hinweis | sofort |
| Passt zum Amateurfußball? | sehr | sehr | sehr | sehr | sehr |
| Aufwand gerechtfertigt? | ja, klein | ja, mittel | ja, mittel bis groß | ja, mittel | ja, mittel |
""")
import sys; open(sys.argv[1],'w').write('\n'.join(o))
