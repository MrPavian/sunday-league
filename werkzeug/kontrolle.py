# ROADMAP 75 a: Wirkung je Platzklasse gegen viele Vergleichsspiele ohne Befehl (unverbunden). python3 -I kontrolle.py <Ordner Befehle …> -- <Ordner ohne Befehl …>
import glob, json, math, os, sys
a = sys.argv[1:]; i = a.index('--')
def load(ds):
    D = {}
    for d in ds:
        for f in sorted(glob.glob(d + '/*.jsonl')):
            b = os.path.basename(f)[:-6].split('_'); D.setdefault((b[0], '_'.join(b[1:-1])), []).extend(json.loads(l) for l in open(f))
    return D
O, C = load(a[:i]), load(a[i + 1:])
def ms(v): m = sum(v) / len(v); return m, sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v)
G = {'klein': ('hinterhof', 'halle', 'ascheplatz'), '7er': ('rasenplatz',), '9er': ('sportplatz',)}
F = ((2, 3, 'goals', 0, 1), (3, 2, 'against', 0, 1), (4, 5, 'shots', .8, 1), (5, 4, 'oppShots', .8, 1), (6, None, 'poss', .01, 100), (11, 12, 'tire', .03, -1))
def side(p, i, j): # Werte einer Mannschaft ohne Befehl, beide Seiten, je Spiel gemittelt
    return [((r[i] + r[j]) / 2 if j is not None else .5) for r in C.get((p, '-'), []) if len(r) > max(i, j or 0)]
for g, ps in G.items():
    print(g, 'Vergleichsspiele', [len(side(p, 2, 3)) for p in ps])
    for o in sorted({k[1] for k in O if k[1] != '-' and k[0] in ps}):
        out = []; n = 0; dd = []
        for i, j, name, least, k in F:
            num = var = 0; cnt = 0
            for p in ps:
                X = [r[i] for r in O.get((p, o), []) if len(r) > i]; Y = side(p, i, j)
                if len(X) < 10 or len(Y) < 10: continue
                m, s = ms(X); b, t = ms(Y); num += m - b; var += s + t; cnt += 1
            if not cnt: continue
            d, s = num / cnt, math.sqrt(var) / cnt
            if abs(d) > 1.96 * s and abs(d) >= least: out.append(f"{name}{'↑' if d * (-1 if name == 'tire' else 1) > 0 else '↓'} {d * k:+.2f}±{s * abs(k):.2f}")
        R = {}
        for p in ps:
            for r in O.get((p, o), []): R.setdefault((p, r[0]), {})[r[1]] = r[2] - r[3]
        v = [(x[0] + x[1]) / 2 for x in R.values() if len(x) == 2]; m, s = ms(v); s = math.sqrt(s)
        print(f"  {o:22}{2 * len(v):4}  Diff {m:+.2f}±{s:.2f}{'*' if abs(m) > 1.96 * s else ' '}  {', '.join(out)}")
