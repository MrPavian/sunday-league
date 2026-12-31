# Falsche Neun je Grundordnung: Unterschied je Startwert und Seite gegen dieselbe Grundordnung ohne Befehl. python3 -I sysausw.py <Ordner>
import glob, json, math, sys
d = sys.argv[1]
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
def L(k): return {(r[0], r[1]): r for f in glob.glob(f'{d}/{k}_?.jsonl') for r in map(json.loads, open(f))}
def seeds(R, f): 
    S = {}
    for (s, t), r in R.items(): S.setdefault(s, []).append(f(r, (s, t)))
    return [sum(v) / 2 for v in S.values() if len(v) == 2]
fmt = lambda n, v: (lambda m, s: f"{n} {m:+.2f}±{s:.2f}{'*' if abs(m) > 1.96 * s else ' '}")(*ms(v))
for k in ('grossfeld_4-3-3', 'grossfeld_4-2-3-1', 'sportplatz_3-4-1', 'rasenplatz_2-2-2'):
    O, A, B = (L(f'{k}_{v}') for v in ('ohne', 'alt', 'B')); g = lambda r: r[2] - r[3]
    print(f'{k:20}', len(O), fmt('ohne', seeds(O, lambda r, _: g(r))), '|', fmt('alt−ohne', seeds(A, lambda r, i: g(r) - g(O[i]))), fmt('B−ohne', seeds(B, lambda r, i: g(r) - g(O[i]))), fmt('B−alt', seeds(B, lambda r, i: g(r) - g(A[i]))),
          '| Schüsse', fmt('alt', seeds(A, lambda r, i: r[4] - O[i][4])), fmt('B', seeds(B, lambda r, i: r[4] - O[i][4])))
for p in ('sportplatz', 'grossfeld'):
    A, B = (L(f'{p}_normal_{v}') for v in ('alt', 'B')); g = lambda r: r[2] - r[3]
    print(f'{p:20}', len(A), fmt('alt', seeds(A, lambda r, _: g(r))), fmt('B', seeds(B, lambda r, _: g(r))), fmt('B−alt', seeds(B, lambda r, i: g(r) - g(A[i]))), '| Schüsse B−alt', fmt('', seeds(B, lambda r, i: r[4] - A[i][4])))
