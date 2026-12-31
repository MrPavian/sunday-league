# Vorgaben für kleine Plätze gegen dieselben Startwerte ohne Befehl. python3 -I befehlausw.py <Ordner>
import glob, json, math, os, sys
D = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.jsonl')):
    p, o, _ = os.path.basename(f)[:-6].split('_'); D.setdefault((p, o), []).extend(json.loads(l) for l in open(f))
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
for p in ('hinterhof', 'parkplatz', 'halle', 'ascheplatz'):
    B = {r[0]: r for r in D[p, '-']}; g = [r[2] + r[3] for r in B.values()]
    print(f'{p}: ohne Befehl {len(B)} Spiele, Tore {sum(g)/len(g):.2f}, 0/1 {sum(x<2 for x in g)/len(g):.0%}, 5+ {sum(x>4 for x in g)/len(g):.0%}')
    for (q, o), R in D.items():
        if q != p or o == '-': continue
        def base(r, i): b = B[r[0]]; return b[i] if r[1] == 0 else {2: b[3], 3: b[2], 4: b[5], 5: b[4]}[i]
        d = [ms([r[i] - base(r, i) for r in R]) for i in (2, 3, 4, 5)]; t = ms([(r[2] - r[3]) - (base(r, 2) - base(r, 3)) for r in R]); g = [r[2] + r[3] for r in R]; bp = 1 - 0
        print(f'  {o:15} {len(R)} Spiele  Tore {d[0][0]:+.2f}±{d[0][1]:.2f}  Gegentore {d[1][0]:+.2f}±{d[1][1]:.2f}  Differenz {t[0]:+.2f}±{t[1]:.2f}  Schüsse {d[2][0]:+.1f}±{d[2][1]:.1f}  gegen {d[3][0]:+.1f}±{d[3][1]:.1f}  Ballbesitz {sum(r[6] for r in R)/len(R):.0%}  Pässe an {sum(r[8] for r in R)/sum(r[7] for r in R):.0%}  Bande {sum(r[9] for r in R)/len(R):.1f}  Torwart vorn {sum(r[10] for r in R)/len(R):.0%}  | Tore {sum(g)/len(g):.2f}, 0/1 {sum(x<2 for x in g)/len(g):.0%}, 5+ {sum(x>4 for x in g)/len(g):.0%}')
