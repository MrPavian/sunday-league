# Ein Befehl: alte und neue Fassung gegen dieselben Startwerte ohne Befehl. python3 -I neunausw.py <Befehl> <Ordner alt> <Ordner neu|->
import glob, json, math, sys
o, a, b = sys.argv[1:4]
def load(d, p, x): return [json.loads(l) for f in glob.glob(f'{d}/{p}_{x}_*.jsonl') for l in open(f)]
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
def show(rows): return '  '.join(f"{n} {m:+.2f}±{s:.2f}{'*' if abs(m) > 1.96 * s else ' '}" for n, (m, s) in rows)
def cmp(R, B):
    B = {r[0]: r for r in B}; f = lambda r, i: B[r[0]][i] if r[1] == 0 else B[r[0]][{2: 3, 3: 2, 4: 5, 5: 4}[i]]
    R = [r for r in R if r[0] in B]
    return [('Diff', ms([r[2] - r[3] - f(r, 2) + f(r, 3) for r in R]))] + [(n, ms([r[i] - f(r, i) for r in R])) for i, n in ((2, 'Tore'), (3, 'Gegentore'), (4, 'Schüsse'), (5, 'Schüsse Gegner'))], len(R)
ALL = {'alt': [], 'neu': []}
for p in ('halle', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld'):
    B = load(a, p, '-')
    for n, d in (('alt', a), ('neu', b)):
        R = load(d, p, o) if d != '-' else []
        if R and B: r, k = cmp(R, B); print(f'{p:11}{n} {k:4}  {show(r)}'); ALL[n].append(r[0][1])
    X, Y = {(r[0], r[1]): r for r in load(a, p, o)}, load(b, p, o) if b != '-' else []
    if Y and X: print(f"{p:11}neu gegen alt  {show([(t, ms([g(r) - g(X[(r[0], r[1])]) for r in Y if (r[0], r[1]) in X])) for t, g in (('Diff', lambda r: r[2] - r[3]), ('Tore', lambda r: r[2]), ('Schüsse', lambda r: r[4]))])}")
for n, v in ALL.items():
    if v: w = [1 / s ** 2 for _, s in v]; print(n, 'alle Plätze Diff %+.2f±%.2f' % (sum(m * k for (m, _), k in zip(v, w)) / sum(w), sum(w) ** -.5))
