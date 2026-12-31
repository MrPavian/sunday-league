# Auswertung von stilplatz.sh: je Platz Tordifferenz jeder Spielweise (alle Gegner, beide Seiten), Profil und Paarungen. python3 -I stilauswertung.py <Ausgabeordner> [m]
import glob, json, math, os, sys
from collections import defaultdict
d = sys.argv[1]; matrix = len(sys.argv) > 2
ORDER = ['hinterhof', 'parkplatz', 'halle', 'park', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld']; S = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern']
for p in ORDER:
    rows = [json.loads(l) for f in sorted(glob.glob(f'{d}/{p}_*.jsonl')) for l in open(f)]
    if not rows: continue
    D, prof, pair = defaultdict(list), defaultdict(list), defaultdict(list)
    for a, b, ga, gb, sa, pa, na, da, sb, pb, nb, db in rows:
        D[a].append(ga - gb); D[b].append(gb - ga); pair[a, b].append(ga - gb); pair[b, a].append(gb - ga)
        prof[a].append((ga, gb, sa, sb, pa, na, da)); prof[b].append((gb, ga, sb, sa, pb, nb, db))
    side = [r[2] - r[3] for r in rows]; goals = [r[2] + r[3] for r in rows]
    print(f'\n== {p}: {len(rows)} Spiele, {sum(goals)/len(rows):.2f} Tore, 0/1 Tor {sum(g < 2 for g in goals)/len(rows):.0%}, 5+ {sum(g > 4 for g in goals)/len(rows):.0%}, Seite {sum(side)/len(side):+.2f}')
    for s in S:
        x = D[s]; n = len(x); m = sum(x)/n; se = math.sqrt(sum((v - m)**2 for v in x)/(n - 1)/n); q = [sum(c)/n for c in zip(*prof[s])]
        print(f"  {s:11} {m:+.2f} ± {se:.2f} {'***' if abs(m) > 3*se else '*' if abs(m) > 2*se else '':3} Tore {q[0]:.2f}:{q[1]:.2f}  Schüsse {q[2]:4.1f}:{q[3]:4.1f}  Ballbesitz {q[4]:.0%}  Pässe {q[5]:3.0f} ({q[6]/max(1, q[5]):.0%} an)")
    if matrix:
        print('  Zeile gegen Spalte   ' + ' '.join(f'{t[:6]:>6}' for t in S))
        for s in S: print(f'  {s:20}' + ' '.join('     –' if s == t else f'{sum(pair[s, t])/len(pair[s, t]):+6.2f}' for t in S))
