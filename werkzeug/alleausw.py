# ROADMAP 75 a: Wirkung jedes Befehls je Platz, gesicherte Unterschiede (±1,96 SE). python3 -I alleausw.py <Ordner>
import glob, json, math, os, sys
D = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.jsonl')):
    b = os.path.basename(f)[:-6]; p, o = b.split('_')[0], '_'.join(b.split('_')[1:-1]); D.setdefault((p, o), []).extend(json.loads(l) for l in open(f))
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
F = ((2, 'Tore', 0), (3, 'Gegentore', 0), (4, 'Schüsse', .8), (5, 'Schüsse Gegner', .8))
for p in ('hinterhof', 'halle', 'ascheplatz', 'rasenplatz', 'sportplatz'):
    B = {r[0]: r for r in D.get((p, '-'), [])}
    if not B: continue
    print(p, len(B), 'Spiele ohne Befehl')
    for (q, o), R in sorted(D.items()):
        if q != p or o == '-': continue
        R = [r for r in R if r[0] in B]
        def base(r, i): b = B[r[0]]; return b[i] if r[1] == 0 else {2: b[3], 3: b[2], 4: b[5], 5: b[4]}[i]
        t = ms([(r[2] - r[3]) - (base(r, 2) - base(r, 3)) for r in R]); out = []
        for i, name, least in F:
            m, s = ms([r[i] - base(r, i) for r in R])
            if abs(m) > 1.96 * s and abs(m) >= least: out.append(f'{name} {m:+.2f}±{s:.2f}')
        print(f"  {'*' if abs(t[0]) > 1.96 * t[1] else ' '} {o:16} {len(R):3} Diff {t[0]:+.2f}±{t[1]:.2f}  {', '.join(out)}")
