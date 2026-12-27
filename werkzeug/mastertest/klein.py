# klein.py: wertet klein/<Platz>-<Variante>-<Teil>.json aus (gepaart nach Spielnummer i): Tore, Fouls, Karten – v174 gegen v173 und gegen ohneCONTACT.
import json, glob, os, statistics as S, collections
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'klein'); d = collections.defaultdict(dict)
for f in glob.glob(f'{D}/*.json'):
    p, v, t = os.path.basename(f)[:-5].rsplit('-', 2)
    for z in open(f):
        if not z.strip(): continue
        o = json.loads(z)
        for x in (o if isinstance(o, list) else [o]):
            d[p, v][t, x['i']] = x
def wert(x, k): return sum(x['tore']) if k == 'tore' and isinstance(x['tore'], list) else x['tore'] if k == 'tore' else x['c'].get(k, 0)
plaetze = sorted({p for p, _ in d}); summe = collections.defaultdict(list)
for k in ('tore', 'foul', 'card', 'pass', 'shot'):
    print('\n' + k)
    for p in plaetze:
        a = d[p, 'v174']
        for v in ('v173', 'ohneCONTACT'):
            b = d.get((p, v), {}); g = sorted(set(a) & set(b))
            if len(g) < 2: continue
            u = [wert(a[i], k) - wert(b[i], k) for i in g]; m, se = S.mean(u), S.stdev(u) / len(u)**.5; summe[k, v] += u
            print(f'  {p:11} gegen {v:12} n={len(g):4} {S.mean(wert(b[i],k) for i in g):6.2f} → {S.mean(wert(a[i],k) for i in g):6.2f}  {m:+.2f} ± {se:.2f} ({m/se if se else 0:+.1f} SE)')
    for v in ('v173', 'ohneCONTACT'):
        u = summe[k, v]
        if len(u) > 1: m, se = S.mean(u), S.stdev(u) / len(u)**.5; print(f'  zusammen    gegen {v:12} n={len(u):4} {m:+.3f} ± {se:.3f} ({m/se if se else 0:+.1f} SE)')
