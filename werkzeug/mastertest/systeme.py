# systeme.py: wertet systeme/<Platz>-<r>.json aus: je System Tordifferenz je Spiel mit Unsicherheit (über Paarungen = Runden gruppiert).
import json, glob, re, sys, collections, statistics as S, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'systeme')
for platz in 'hinterhof halle rasenplatz sportplatz grossfeld'.split():
    runden = []
    for f in sorted(glob.glob(f'{D}/{platz}-*.json')):
        runden += [json.loads(l) for l in open(f) if l.strip()]
    if not runden: continue
    spiele = sum(len(r) for r in runden)
    tore = [a + b for r in runden for _, _, a, b in r]
    print(f'\n{platz}: {spiele} Spiele, {S.mean(tore):.2f} Tore, 0:0 {100*sum(t==0 for t in tore)/spiele:.0f} %')
    je = collections.defaultdict(list); pkt = collections.defaultdict(list)
    for r in runden:
        d = collections.defaultdict(list)
        for a, b, x, y in r:
            d[a].append(x - y); d[b].append(y - x)
            pkt[a].append(3*(x>y)+(x==y)); pkt[b].append(3*(y>x)+(x==y))
        for s in d: je[s].append(S.mean(d[s]))
    for s in sorted(je, key=lambda s: -S.mean(je[s])):
        m = S.mean(je[s]); se = S.stdev(je[s]) / len(je[s])**.5
        print(f'  {s:10} {m:+.2f} ± {se:.2f}  ({m/se:+.1f} SE)  Punkte je Spiel {S.mean(pkt[s]):.2f}')
