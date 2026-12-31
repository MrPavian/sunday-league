# Tordifferenz je Startwert über beide Seiten (ohne Befehl hebt sie sich genau auf, deshalb kein Vergleichsspiel nötig). python3 -I paardiff.py <Name=Ordner …> -- <Befehl>
import glob, json, math, sys
a = sys.argv[1:]; i = a.index('--'); V = [x.split('=') for x in a[:i]]; o = a[i + 1]
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
S = {}
for n, d in V:
    for p in ('hinterhof', 'halle', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld'):
        R = {}
        for f in glob.glob(f'{d}/{p}_{o}_*.jsonl'):
            for l in open(f): r = json.loads(l); R.setdefault(r[0], {})[r[1]] = r
        S[n, p] = {k: v for k, v in R.items() if len(v) == 2}
for p in ('hinterhof', 'halle', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld'):
    out = []
    for n, _ in V:
        R = S[n, p]
        if not R: continue
        m, s = ms([(v[0][2] - v[0][3] + v[1][2] - v[1][3]) / 2 for v in R.values()]); out.append(f"{n} {m:+.2f}±{s:.2f}{'*' if abs(m) > 1.96 * s else ' '}({2 * len(R)})")
        if n != V[0][0]:
            K = [k for k in R if k in S[V[0][0], p]]
            f = lambda v: (v[0][2] - v[0][3] + v[1][2] - v[1][3]) / 2
            if K: m, s = ms([f(R[k]) - f(S[V[0][0], p][k]) for k in K]); out.append(f"[Gewinn {m:+.2f}±{s:.2f}]")
    if out: print(f'{p:11}', '  '.join(out))
